// ---------- Helpers ----------
const THEME_KEY = "novella-theme";
const CART_KEY = "novella-cart";
const $ = (selector) => document.querySelector(selector);

const readStore = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (err) {
    return fallback;
  }
};
const writeStore = (key, value) => {
  try { localStorage.setItem(key, value); } catch (err) { /* storage blocked */ }
};

// ---------- Footer year (BOM: Date) ----------
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- Mobile menu ----------
const menuBtn = $("#menu-btn");
const navList = $("#nav-list");
if (menuBtn && navList) {
  menuBtn.addEventListener("click", () => {
    navList.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(navList.classList.contains("open")));
  });
}

// ---------- Dark mode with localStorage ----------
const themeBtn = $("#theme-btn");
const applyTheme = (mode) => {
  document.body.classList.toggle("dark", mode === "dark");
  if (themeBtn) themeBtn.textContent = mode === "dark" ? "Light mode" : "Dark mode";
};
applyTheme(readStore(THEME_KEY, "light"));
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    const next = document.body.classList.contains("dark") ? "light" : "dark";
    writeStore(THEME_KEY, next);
    applyTheme(next);
  });
}

// ---------- Back to top button (BOM: window.scrollTo) ----------
const toTop = document.createElement("button");
toTop.type = "button";
toTop.className = "btn to-top";
toTop.textContent = "Back to top";
document.body.append(toTop);
window.addEventListener("scroll", () => {
  toTop.classList.toggle("show", window.scrollY > 400);
});
toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ---------- Bag (cart) ----------
let allBooks = [];
const getCart = () => {
  try { return JSON.parse(readStore(CART_KEY, "[]")) || []; } catch (err) { return []; }
};
const updateCartUI = () => {
  const cart = getCart();
  const badge = $("#cart-count");
  if (badge) badge.textContent = cart.length;
  const summary = $("#cart-summary");
  if (summary) {
    const books = cart.map((id) => allBooks.find((b) => b.id === id)).filter(Boolean);
    const total = books.reduce((sum, b) => sum + b.price, 0);
    summary.textContent = books.length === 0
      ? "Your bag is empty."
      : `${books.length} book${books.length === 1 ? "" : "s"} in your bag. Total: Rs. ${total}`;
  }
};
const addToCart = (id) => {
  const cart = getCart();
  cart.push(id);
  writeStore(CART_KEY, JSON.stringify(cart));
  updateCartUI();
};
const clearBtn = $("#clear-cart");
if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    writeStore(CART_KEY, "[]");
    updateCartUI();
  });
}

// ---------- Checkout ----------
const checkoutBtn = $("#checkout");
const checkoutMsg = $("#checkout-msg");
if (checkoutBtn && checkoutMsg) {
  checkoutBtn.addEventListener("click", () => {
    const books = getCart().map((id) => allBooks.find((b) => b.id === id)).filter(Boolean);
    if (books.length === 0) {
      checkoutMsg.textContent = "Your bag is empty. Add a book first.";
      return;
    }
    const total = books.reduce((sum, b) => sum + b.price, 0);
    checkoutMsg.textContent = `Order placed: ${books.length} book${books.length === 1 ? "" : "s"}, total Rs. ${total}. This is a demo shop, so no payment was taken.`;
    writeStore(CART_KEY, "[]");
    updateCartUI();
  });
}

// ---------- Load books and build cards (fetch + DOM) ----------
const grid = $("#book-grid");
const statusEl = $("#status");

const makeCard = (book) => {
  const card = document.createElement("article");
  card.className = "card";

  const cover = document.createElement("div");
  cover.className = `cover ${book.cover}`;
  const title = document.createElement("h3");
  title.textContent = book.title;
  const by = document.createElement("span");
  by.className = "by";
  by.textContent = book.author;
  cover.append(title, by);

  const meta = document.createElement("div");
  meta.className = "meta";
  const cat = document.createElement("span");
  cat.textContent = book.category;
  const stars = document.createElement("span");
  stars.textContent = `${"★".repeat(book.rating)}${"☆".repeat(5 - book.rating)}`;
  stars.setAttribute("aria-label", `${book.rating} out of 5 stars`);
  meta.append(cat, stars);

  const blurb = document.createElement("p");
  blurb.className = "blurb";
  blurb.textContent = book.blurb;

  const buy = document.createElement("div");
  buy.className = "buy";
  const price = document.createElement("span");
  price.className = "price";
  price.textContent = `Rs. ${book.price}`;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = "Add to bag";
  btn.addEventListener("click", () => addToCart(book.id));
  buy.append(price, btn);

  card.append(cover, meta, blurb, buy);
  return card;
};

const render = (list) => {
  grid.replaceChildren(...list.map(makeCard));
  statusEl.textContent = list.length === 0
    ? "No books match. Try a different word or category."
    : `Showing ${list.length} book${list.length === 1 ? "" : "s"}.`;
};

const loadBooks = async () => {
  try {
    const response = await fetch("data/items.json");
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return await response.json();
  } catch (err) {
    statusEl.textContent = "The shelf could not be loaded. Refresh the page to try again.";
    return [];
  }
};

// ---------- Filter and search ----------
const setupFilters = () => {
  const searchBox = $("#search");
  const chips = $("#chips");
  if (!searchBox || !chips) return;
  let category = "All";
  let query = "";

  const apply = () => {
    const filtered = allBooks.filter((b) => {
      const matchesCat = category === "All" || b.category === category;
      const matchesText = `${b.title} ${b.author}`.toLowerCase().includes(query);
      return matchesCat && matchesText;
    });
    render(filtered);
  };

  const categories = ["All", ...new Set(allBooks.map((b) => b.category))];
  const buttons = categories.map((name) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = name === "All" ? "chip active" : "chip";
    chip.textContent = name;
    chip.addEventListener("click", () => {
      category = name;
      buttons.forEach((c) => c.classList.toggle("active", c === chip));
      apply();
    });
    return chip;
  });
  chips.replaceChildren(...buttons);

  searchBox.addEventListener("input", () => {
    query = searchBox.value.trim().toLowerCase();
    apply();
  });
};

const initShelf = async () => {
  if (!grid) return;
  allBooks = await loadBooks();
  const limit = Number(grid.dataset.limit);
  if (limit) {
    render([...allBooks].sort((a, b) => b.rating - a.rating).slice(0, limit));
  } else {
    render(allBooks);
    setupFilters();
  }
  updateCartUI();
};
initShelf();
updateCartUI();

// ---------- Contact form validation ----------
const form = $("#contact-form");
const msg = $("#form-msg");
if (form && msg) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const topic = form.elements.topic.value;
    const message = form.elements.message.value.trim();
    const errors = [];

    if (name === "") errors.push("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("Enter a valid email address, like name@example.com.");
    if (topic === "") errors.push("Choose what your message is about.");
    if (message.length < 10) errors.push("Write a message of at least 10 characters.");

    const lines = errors.length > 0 ? errors : [`Thanks, ${name}. We will reply to ${email} within one day.`];
    msg.className = errors.length > 0 ? "msg error" : "msg";
    msg.replaceChildren(...lines.map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }));
    if (errors.length === 0) form.reset();
  });
}

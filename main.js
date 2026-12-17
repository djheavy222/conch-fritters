const TITLES = {
  en: "Menu · Roatán's Famous Conch Fritters",
  es: "Menú · Roatán's Famous Conch Fritters",
};

const langButtons = [...document.querySelectorAll("[data-set-lang]")];
const lightbox = document.getElementById("lightbox");
const stage = document.getElementById("lb-stage");
const lbImg = document.getElementById("lb-img");
const lbTitle = document.getElementById("lb-title");
const lbZoom = document.getElementById("lb-zoom");
const lbStatus = document.getElementById("lb-status");
const mainEl = document.querySelector("main");
const footerEl = document.querySelector("footer");

let opener = null;
let baseScale = 1;
let scale = 1;
let x = 0;
let y = 0;
let lastTap = 0;
let drag = null;
let pinch = null;
const pts = new Map();

function loadMenus(lang) {
  document.querySelectorAll("img[data-src]").forEach((img) => {
    const panel = img.closest("[data-lang-panel]");
    const which = panel ? panel.dataset.langPanel : "";
    if (lang === which && !img.getAttribute("src")) {
      img.src = img.dataset.src;
    }
  });
}

function applyLang(lang, fromUser) {
  if (!TITLES[lang]) return;
  document.documentElement.dataset.lang = lang;
  document.documentElement.lang = lang === "es" ? "es" : "en";
  document.title = TITLES[lang];
  loadMenus(lang);
  langButtons.forEach((btn) => {
    const on = btn.dataset.setLang === lang;
    btn.setAttribute("aria-checked", on ? "true" : "false");
    btn.tabIndex = on ? 0 : -1;
  });
  if (fromUser) {
    try {
      localStorage.setItem("cf-lang", lang);
    } catch (e) {
      /* storage can be blocked; the hash still keeps the choice */
    }
    history.replaceState(null, "", `#${lang}`);
  }
}

langButtons.forEach((btn, index) => {
  btn.addEventListener("click", () => {
    applyLang(btn.dataset.setLang, true);
  });
  btn.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % langButtons.length
        : (index + langButtons.length - 1) % langButtons.length;
    applyLang(langButtons[next].dataset.setLang, true);
    langButtons[next].focus();
  });
});

applyLang(document.documentElement.dataset.lang || "en", false);

function applyTransform() {
  lbImg.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  const pct = Math.max(1, Math.round((scale / baseScale) * 100));
  lbZoom.textContent = `${pct}%`;
}

function clampPan() {
  const sw = stage.clientWidth;
  const sh = stage.clientHeight;
  const iw = lbImg.naturalWidth * scale;
  const ih = lbImg.naturalHeight * scale;
  if (iw <= sw) x = (sw - iw) / 2;
  else x = Math.min(0, Math.max(sw - iw, x));
  if (ih <= sh) y = (sh - ih) / 2;
  else y = Math.min(0, Math.max(sh - ih, y));
}

function zoomAt(cx, cy, next) {
  const max = baseScale * 6;
  const min = baseScale;
  next = Math.max(min, Math.min(max, next));
  if (!Number.isFinite(next) || next <= 0 || scale <= 0) return;
  const k = next / scale;
  x = cx - (cx - x) * k;
  y = cy - (cy - y) * k;
  scale = next;
  clampPan();
  applyTransform();
}

function fit() {
  const sw = stage.clientWidth;
  const sh = stage.clientHeight;
  const iw = lbImg.naturalWidth || 1;
  const ih = lbImg.naturalHeight || 1;
  baseScale = Math.min(sw / iw, sh / ih);
  scale = baseScale;
  x = (sw - iw * scale) / 2;
  y = (sh - ih * scale) / 2;
  applyTransform();
}

function announce() {
  lbStatus.textContent = `Zoom ${lbZoom.textContent}`;
}

function openLightbox(src, title, button) {
  opener = button;
  lbTitle.textContent = title;
  lbImg.alt = title;
  lightbox.hidden = false;
  document.body.classList.add("is-lb");
  mainEl.setAttribute("aria-hidden", "true");
  footerEl.setAttribute("aria-hidden", "true");
  const abs = new URL(src, location.href).href;
  if (lbImg.src !== abs) {
    lbImg.onload = () => fit();
    lbImg.src = src;
  } else if (lbImg.complete && lbImg.naturalWidth) {
    requestAnimationFrame(fit);
  }
  document.getElementById("lb-close").focus();
}

function closeLightbox() {
  if (lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.classList.remove("is-lb");
  mainEl.removeAttribute("aria-hidden");
  footerEl.removeAttribute("aria-hidden");
  if (opener) opener.focus();
}

document.querySelectorAll(".menu-open").forEach((button) => {
  button.addEventListener("click", () => {
    const img = button.querySelector("img");
    const heading = button.closest("figure").querySelector("h2");
    const src = img.getAttribute("src") || img.dataset.src;
    if (!img.getAttribute("src") && img.dataset.src) img.src = img.dataset.src;
    openLightbox(src, heading.textContent.trim(), button);
  });
});

document.getElementById("lb-close").addEventListener("click", closeLightbox);
document.getElementById("lb-fit").addEventListener("click", () => {
  fit();
  announce();
});
document.getElementById("lb-in").addEventListener("click", () => {
  zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, scale * 1.35);
  announce();
});
document.getElementById("lb-out").addEventListener("click", () => {
  zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, scale / 1.35);
  announce();
});

document.addEventListener("keydown", (event) => {
  if (lightbox.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeLightbox();
    return;
  }
  if (event.key === "+" || event.key === "=") {
    zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, scale * 1.35);
    announce();
  } else if (event.key === "-" || event.key === "_") {
    zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, scale / 1.35);
    announce();
  } else if (event.key === "0") {
    fit();
    announce();
  } else if (event.key === "Tab") {
    const focusable = [...lightbox.querySelectorAll("button")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

stage.addEventListener(
  "wheel",
  (event) => {
    if (lightbox.hidden) return;
    event.preventDefault();
    const rect = stage.getBoundingClientRect();
    const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAt(event.clientX - rect.left, event.clientY - rect.top, scale * factor);
  },
  { passive: false },
);

function pinchInfo() {
  const [a, b] = [...pts.values()];
  return {
    dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    cx: (a.x + b.x) / 2,
    cy: (a.y + b.y) / 2,
  };
}

stage.addEventListener("pointerdown", (event) => {
  if (lightbox.hidden) return;
  stage.setPointerCapture(event.pointerId);
  pts.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pts.size === 1) {
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ox: x,
      oy: y,
      moved: 0,
    };
    pinch = null;
    stage.classList.add("is-grabbing");
  } else if (pts.size === 2) {
    drag = null;
    const info = pinchInfo();
    pinch = { dist: info.dist, scale };
  }
});

stage.addEventListener("pointermove", (event) => {
  if (!pts.has(event.pointerId)) return;
  pts.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pts.size >= 2 && pinch) {
    const info = pinchInfo();
    const rect = stage.getBoundingClientRect();
    zoomAt(
      info.cx - rect.left,
      info.cy - rect.top,
      pinch.scale * (info.dist / pinch.dist),
    );
    return;
  }
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
  x = drag.ox + dx;
  y = drag.oy + dy;
  clampPan();
  applyTransform();
});

function endPointer(event, allowTap) {
  const wasDrag = drag && drag.id === event.pointerId ? drag : null;
  pts.delete(event.pointerId);
  if (drag && drag.id === event.pointerId) drag = null;
  if (pts.size < 2) pinch = null;
  if (pts.size === 1) {
    const [id, point] = [...pts.entries()][0];
    drag = { id, x: point.x, y: point.y, ox: x, oy: y, moved: 99 };
  }
  if (pts.size === 0) stage.classList.remove("is-grabbing");
  if (allowTap && wasDrag && wasDrag.moved < 8 && pts.size === 0) {
    const now = performance.now();
    if (now - lastTap < 280) {
      const rect = stage.getBoundingClientRect();
      const lx = event.clientX - rect.left;
      const ly = event.clientY - rect.top;
      if (scale > baseScale * 1.2) fit();
      else zoomAt(lx, ly, baseScale * 2.5);
      announce();
      lastTap = 0;
    } else {
      lastTap = now;
    }
  }
}

stage.addEventListener("pointerup", (event) => endPointer(event, true));
stage.addEventListener("pointercancel", (event) => endPointer(event, false));

let resizeW = 0;
let resizeH = 0;
window.addEventListener("resize", () => {
  if (lightbox.hidden) return;
  const dw = Math.abs(stage.clientWidth - resizeW);
  const dh = Math.abs(stage.clientHeight - resizeH);
  if (resizeW === 0 || dw > 80 || dh > 140) fit();
  else {
    clampPan();
    applyTransform();
  }
  resizeW = stage.clientWidth;
  resizeH = stage.clientHeight;
});

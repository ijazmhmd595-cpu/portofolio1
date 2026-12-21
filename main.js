
/* MUHAMMAD IJAZ — PORTFOLIO + SUPABASE LIVE GUESTBOOK */

const SUPABASE_CONFIG = {
  url: "https://hzhbowmwwcnehujhegat.supabase.co",
  anonKey: "sb_publishable_8VgYn5wNynl2rDQgnmFncw_G3vuwchT"
};

let supabaseClient = null;

if (window.supabase) {
  try {
    supabaseClient = window.supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.anonKey
    );
  } catch (error) {
    console.error("Supabase initialization error:", error);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;

  // =====================================
  // DARK MODE / LIGHT MODE
  // =====================================

  const themeToggle = document.getElementById("theme-toggle");
  const themeIcon = document.getElementById("theme-icon");

  function applyTheme(theme) {
    const selected = theme === "light" ? "light" : "dark";

    root.setAttribute("data-theme", selected);

    if (themeIcon) {
      themeIcon.classList.toggle("fa-sun", selected === "dark");
      themeIcon.classList.toggle("fa-moon", selected === "light");
    }

    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        selected === "dark"
          ? "Beralih ke mode terang"
          : "Beralih ke mode gelap"
      );
    }

    const meta = document.querySelector('meta[name="theme-color"]');

    if (meta) {
      meta.content = selected === "dark" ? "#0b1020" : "#f5f7fb";
    }
  }

  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem("eksis_theme") || "dark";
  } catch (_) {}

  applyTheme(savedTheme);

  themeToggle?.addEventListener("click", () => {
    const next =
      root.getAttribute("data-theme") === "dark" ? "light" : "dark";

    applyTheme(next);

    try {
      localStorage.setItem("eksis_theme", next);
    } catch (_) {}
  });

  // =====================================
  // MOBILE NAVIGATION
  // =====================================

  const mobileToggle = document.getElementById("mobile-toggle");
  const navLinks = document.getElementById("nav-links");

  function closeMenu() {
    navLinks?.classList.remove("open");
    mobileToggle?.setAttribute("aria-expanded", "false");

    const icon = mobileToggle?.querySelector("i");

    if (icon) {
      icon.classList.remove("fa-xmark");
      icon.classList.add("fa-bars");
    }
  }

  mobileToggle?.addEventListener("click", () => {
    const opened = navLinks?.classList.toggle("open");

    mobileToggle.setAttribute("aria-expanded", String(Boolean(opened)));

    const icon = mobileToggle.querySelector("i");

    if (icon) {
      icon.classList.toggle("fa-xmark", Boolean(opened));
      icon.classList.toggle("fa-bars", !opened);
    }
  });

  navLinks?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", event => {
    if (
      navLinks &&
      mobileToggle &&
      !navLinks.contains(event.target) &&
      !mobileToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  // =====================================
  // ACTIVE NAVIGATION
  // =====================================

  const navItems = document.querySelectorAll('#nav-links a[href^="#"]');
  const sections = document.querySelectorAll("main section[id]");

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        navItems.forEach(link => {
          const active =
            link.getAttribute("href") === `#${entry.target.id}`;

          link.classList.toggle("active", active);

          if (active) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    }, {
      rootMargin: "-25% 0px -60% 0px"
    });

    sections.forEach(section => navObserver.observe(section));

    // SCROLL ANIMATION
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );

      document.querySelectorAll(
        ".section-heading, .about-copy, .info-panel, .skill-card, .project-card, .contact-column, .contact-intro"
      ).forEach(element => {
        element.classList.add("js-reveal");
        revealObserver.observe(element);
      });
    }
  }

  // =====================================
  // CHARACTER COUNTER
  // =====================================

  const messageTextarea = document.getElementById("message");
  const charCounter = document.getElementById("char-count");

  function updateCounter() {
    if (!messageTextarea || !charCounter) return;

    charCounter.textContent =
      `${messageTextarea.value.length} / 1000`;

    charCounter.style.color =
      messageTextarea.value.length >= 950 ? "#ef4444" : "";
  }

  messageTextarea?.addEventListener("input", updateCounter);
  updateCounter();

  // =====================================
  // SUPABASE MESSAGE HELPERS
  // =====================================

  const messageList = document.getElementById("message-list");

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);

  function maskEmail(email) {
    if (!email || !email.includes("@")) return "disamarkan";

    const [user, domain] = email.split("@");

    return `${user.charAt(0)}***@${domain}`;
  }

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Baru saja";

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function showMessageStatus(message, type = "info") {
    if (!messageList) return;

    messageList.innerHTML = `
      <p class="message-status" data-type="${type}">
        ${escapeHTML(message)}
      </p>
    `;
  }

  // =====================================
  // AMBIL PESAN TERBARU DARI SUPABASE
  // =====================================

  let isLoadingMessages = false;

  async function loadMessages() {
    if (!messageList || isLoadingMessages) return;

    if (!supabaseClient) {
      showMessageStatus(
        "Supabase belum berhasil terhubung. Periksa konfigurasi JavaScript.",
        "error"
      );
      return;
    }

    isLoadingMessages = true;

    try {
      const { data, error } = await supabaseClient
        .from("messages")
        .select("id, name, email, message, created_at")
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      if (!data || data.length === 0) {
        showMessageStatus("Belum ada pesan dari pengunjung.");
        return;
      }

      messageList.innerHTML = data.map(msg => `
        <article class="message-card">
          <div class="message-header">
            <strong>
              ${escapeHTML(msg.name)}
              <span>(${escapeHTML(maskEmail(msg.email))})</span>
            </strong>
            <small>${escapeHTML(formatDate(msg.created_at))}</small>
          </div>

          <div class="message-body">
            ${escapeHTML(msg.message).replace(/\n/g, "<br>")}
          </div>
        </article>
      `).join("");

    } catch (error) {
      console.error("Gagal mengambil pesan Supabase:", error);

      showMessageStatus(
        "Pesan belum bisa dimuat. Periksa koneksi atau izin akses Supabase.",
        "error"
      );

    } finally {
      isLoadingMessages = false;
    }
  }

  // Muat pesan saat halaman dibuka
  loadMessages();

  // Perbarui daftar pesan secara berkala
  const refreshMessages = setInterval(() => {
    if (!document.hidden) {
      loadMessages();
    }
  }, 30000);

  // Perbarui pesan ketika pengunjung kembali membuka tab
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      loadMessages();
    }
  });

  // REALTIME: perbarui daftar ketika ada INSERT baru
  if (supabaseClient) {
    supabaseClient
      .channel("portfolio-messages-live")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages"
        },
        () => {
          loadMessages();
        }
      )
      .subscribe(status => {
        console.log("Status realtime Supabase:", status);
      });
  }

  // =====================================
  // CONTACT FORM
  // =====================================

  const contactForm = document.getElementById("contact-form");
  const alertBox = document.getElementById("contact-alert");
  const alertText = document.getElementById("contact-alert-text");
  const closeAlert = document.getElementById("close-alert");
  const submitBtn = document.getElementById("submit-btn");

  let alertTimer;

  function showAlert(message, type = "success") {
    if (!alertBox || !alertText) return;

    clearTimeout(alertTimer);

    alertText.textContent = message;
    alertBox.dataset.type = type;
    alertBox.style.display = "flex";

    alertTimer = setTimeout(() => {
      alertBox.style.display = "none";
    }, 6000);
  }

  closeAlert?.addEventListener("click", () => {
    clearTimeout(alertTimer);

    if (alertBox) {
      alertBox.style.display = "none";
    }
  });

  contactForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");

    const name = nameInput?.value.trim() || "";
    const email = emailInput?.value.trim() || "";
    const message = messageTextarea?.value.trim() || "";

    if (name.length < 2) {
      showAlert("Nama harus diisi minimal 2 karakter.", "error");
      nameInput?.focus();
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert("Format email tidak valid.", "error");
      emailInput?.focus();
      return;
    }

    if (message.length < 5) {
      showAlert("Pesan terlalu pendek. Minimal 5 karakter.", "error");
      messageTextarea?.focus();
      return;
    }

    if (!supabaseClient) {
      showAlert("Koneksi Supabase belum tersedia.", "error");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        'Mengirim... <i class="fa-solid fa-spinner fa-spin"></i>';
    }

    try {
      const { error } = await supabaseClient
        .from("messages")
        .insert([{
          name,
          email,
          message
        }]);

      if (error) throw error;

      showAlert(`Terima kasih, ${name}! Pesanmu berhasil terkirim.`);

      contactForm.reset();
      updateCounter();

      // Ambil ulang pesan setelah berhasil mengirim
      await loadMessages();

    } catch (error) {
      console.error("Gagal mengirim pesan:", error);

      showAlert(
        "Pesan gagal dikirim. Periksa koneksi atau izin tabel Supabase.",
        "error"
      );

    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML =
          'Kirim pesan <i class="fa-solid fa-arrow-right"></i>';
      }
    }
  });

  // =====================================
  // FOOTER YEAR
  // =====================================

  const year = document.getElementById("current-year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  console.log("Portfolio initialized successfully.");
});

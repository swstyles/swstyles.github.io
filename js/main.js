(function () {
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  var form = document.getElementById("order-form");
  var status = document.getElementById("form-status");

  function closeNav() {
    if (!navToggle || !nav) return;
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  var carousel = document.getElementById("face-carousel");
  if (carousel) {
    var slides = Array.prototype.slice.call(carousel.querySelectorAll("[data-carousel-slide]"));
    var carouselStatus = document.getElementById("face-carousel-status");
    var dots = Array.prototype.slice.call(carousel.querySelectorAll("[data-carousel-goto]"));
    var index = 0;
    var startX = 0;
    var startY = 0;
    var tracking = false;
    var intervalMs = 5000;
    var fadeMs = 700;
    var timerId = null;
    var fadeTimer = null;
    var remaining = intervalMs;
    var tickStarted = 0;
    var hoverPaused = false;
    var focusPaused = false;
    var hiddenPaused = document.hidden;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var viewport = document.getElementById("face-carousel-viewport");

    function motionReduced() {
      return reduceMotion.matches;
    }

    function fadeDuration() {
      return motionReduced() ? 0 : fadeMs;
    }

    function isPaused() {
      return hoverPaused || focusPaused || hiddenPaused || motionReduced();
    }

    function syncHeight() {
      if (!viewport) return;
      var max = 0;
      slides.forEach(function (slide) {
        max = Math.max(max, slide.scrollHeight);
      });
      if (max) viewport.style.height = max + "px";
    }

    function clearTimer() {
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    }

    function armTimer(ms) {
      clearTimer();
      if (isPaused() || slides.length < 2) return;
      remaining = ms;
      tickStarted = Date.now();
      timerId = window.setTimeout(function () {
        timerId = null;
        showSlide(index + 1, false);
        armTimer(intervalMs);
      }, ms);
    }

    function pauseTimer() {
      if (!timerId) return;
      remaining = Math.max(0, remaining - (Date.now() - tickStarted));
      clearTimer();
    }

    function resumeTimer() {
      if (isPaused() || timerId) return;
      armTimer(remaining > 0 ? remaining : intervalMs);
    }

    function restartTimer() {
      remaining = intervalMs;
      clearTimer();
      if (!isPaused()) armTimer(intervalMs);
    }

    function showSlide(nextIndex, manual) {
      if (!slides.length) return;
      nextIndex = (nextIndex + slides.length) % slides.length;
      if (nextIndex === index && slides[index].classList.contains("is-active")) {
        if (manual) restartTimer();
        return;
      }

      var outgoing = slides[index];
      var incoming = slides[nextIndex];
      index = nextIndex;

      if (fadeTimer) {
        window.clearTimeout(fadeTimer);
        fadeTimer = null;
      }

      slides.forEach(function (slide) {
        slide.classList.remove("is-leaving");
      });

      if (fadeDuration() && outgoing && outgoing !== incoming) {
        outgoing.classList.add("is-leaving");
        outgoing.classList.remove("is-active");
      } else if (outgoing) {
        outgoing.classList.remove("is-active");
      }

      incoming.classList.add("is-active");

      slides.forEach(function (slide, slideIndex) {
        var active = slideIndex === index;
        slide.hidden = false;
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });

      dots.forEach(function (dot, dotIndex) {
        if (dotIndex === index) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (carouselStatus) carouselStatus.textContent = "Example " + (index + 1) + " of " + slides.length;

      if (fadeDuration() && outgoing && outgoing !== incoming) {
        fadeTimer = window.setTimeout(function () {
          outgoing.classList.remove("is-leaving");
          fadeTimer = null;
        }, fadeDuration());
      }

      syncHeight();
      if (manual) restartTimer();
    }

    carousel.classList.add("is-ready");
    slides.forEach(function (slide) {
      slide.hidden = false;
    });
    showSlide(0, false);
    slides.forEach(function (slide, slideIndex) {
      slide.setAttribute("aria-hidden", slideIndex === 0 ? "false" : "true");
    });
    syncHeight();
    armTimer(intervalMs);

    carousel.querySelectorAll("img").forEach(function (image) {
      if (!image.complete) image.addEventListener("load", syncHeight);
    });
    window.addEventListener("resize", syncHeight);

    carousel.querySelectorAll("[data-carousel-prev]").forEach(function (button) {
      button.addEventListener("click", function () {
        showSlide(index - 1, true);
      });
    });

    carousel.querySelectorAll("[data-carousel-next]").forEach(function (button) {
      button.addEventListener("click", function () {
        showSlide(index + 1, true);
      });
    });

    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        showSlide(Number(dot.getAttribute("data-carousel-goto")), true);
      });
    });

    carousel.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showSlide(index - 1, true);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showSlide(index + 1, true);
      }
    });

    carousel.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "touch") return;
      hoverPaused = true;
      pauseTimer();
    });

    carousel.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "touch") return;
      hoverPaused = false;
      resumeTimer();
    });

    carousel.addEventListener("focusin", function () {
      focusPaused = true;
      pauseTimer();
    });

    carousel.addEventListener("focusout", function (event) {
      if (carousel.contains(event.relatedTarget)) return;
      focusPaused = false;
      resumeTimer();
    });

    document.addEventListener("visibilitychange", function () {
      hiddenPaused = document.hidden;
      if (hiddenPaused) pauseTimer();
      else resumeTimer();
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function () {
        if (motionReduced()) pauseTimer();
        else resumeTimer();
      });
    }

    if (viewport) {
      viewport.addEventListener("pointerdown", function (event) {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        startX = event.clientX;
        startY = event.clientY;
        tracking = true;
        if (viewport.setPointerCapture) viewport.setPointerCapture(event.pointerId);
      });

      viewport.addEventListener("pointerup", function (event) {
        if (!tracking) return;
        tracking = false;
        var dx = event.clientX - startX;
        var dy = event.clientY - startY;
        if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
        if (dx < 0) showSlide(index + 1, true);
        else showSlide(index - 1, true);
      });

      viewport.addEventListener("pointercancel", function () {
        tracking = false;
      });
    }
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var name = form.name.value.trim();
      var email = form.email.value.trim();
      var job = form.job.value.trim();
      var needs = form.needs.value.trim();

      if (!name || !email || !job || !needs) {
        if (status) status.textContent = "Please fill in your name, email, the kind of job, and what you need.";
        return;
      }

      var attachLines = [
        "Please attach the photos for this job:",
        "- For a fix: the original photo and the AI-edited photo",
        "- For a composite: the source photos of the people, plus any scene reference",
        "- For other Photoshop work: the photos that need editing"
      ];

      var subject = "Photo order from " + name;
      var body = [
        "Name: " + name,
        "Email: " + email,
        "Kind of job: " + job,
        "",
        "What I need:",
        needs,
        ""
      ].concat(attachLines).join("\n");

      var mailto = "mailto:swstyles@gmail.com"
        + "?subject=" + encodeURIComponent(subject)
        + "&body=" + encodeURIComponent(body);

      if (status) {
        status.textContent = "Your email app should open with the order filled in. Attach the photos for this job before you send.";
      }

      window.location.href = mailto;
    });
  }
})();

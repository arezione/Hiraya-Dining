// Reservation form, sample table availability, and price calculations.
// RESERVATION DEMO
// Handles table selection, allergy disclosure, menu checklists, fee calculations,
// form validation, and a print-friendly preview. It does not book or charge customers.

const form = document.getElementById("reservation-form");

if (form) {
  // Physical table inventory used by the local demonstration.
  const tables = [
    { id: "Table 01", cap: 2 },
    { id: "Table 02", cap: 2 },
    { id: "Table 03", cap: 4 },
    { id: "Table 04", cap: 4 },
    { id: "Table 05", cap: 4 },
    { id: "Table 06", cap: 4 },
    { id: "Table 07", cap: 8 },
    { id: "Table 08", cap: 8 },
    { id: "Table 09", cap: 12 },
    { id: "Table 10", cap: 12 }
  ];

  // Cache the controls used by the reservation form.
  const tableSelect = document.getElementById("table-select");
  const branch = form.elements.branch;
  const date = form.elements.date;
  const time = form.elements.time;
  const guests = form.elements.guests;
  const availability = document.getElementById("availability-message");
  const alternatives = document.getElementById("alternatives");

  const peso = value =>
    "₱" + Number(value).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  // Store selected quantities by menu item ID.
  let selectedItems = {};

  // Prevent past dates from being selected.
  document.getElementById("reservation-date").min =
    new Date().toISOString().slice(0, 10);

  // Create a key for the sample availability pattern.
  function availabilityKey() {
    return [branch.value, date.value, time.value].join("|");
  }

  // Availability is simulated locally and is not shared with other visitors.
  function isSampleTableBusy(tableId) {
    if (!branch.value || !date.value || !time.value) return false;

    const seed = [...(availabilityKey() + tableId)].reduce(
      (sum, char) => sum + char.charCodeAt(0),
      0
    );

    return seed % 7 === 0 || seed % 11 === 0;
  }

  // Refresh table options when reservation details change.
  function updateTables() {
    tableSelect.innerHTML =
      '<option value="">Choose a table</option>' +
      tables.map(table =>
        `<option value="${table.id}" ${
          table.cap < Number(guests.value) ? "disabled" : ""
        }>${table.id} · ${
          table.cap === 12 ? "10–12" : table.cap
        } seats${
          isSampleTableBusy(table.id) ? " · sample unavailable" : ""
        }</option>`
      ).join("");

    availability.textContent =
      "Sample availability is simulated in this browser; it is not a live booking system.";

    alternatives.textContent = "";
  }

  [branch, date, time, guests].forEach(control =>
    control.addEventListener("change", updateTables)
  );

  // Validate capacity and suggest another table if the selected one is busy.
  tableSelect.addEventListener("change", () => {
    const chosen = tables.find(table => table.id === tableSelect.value);

    if (!chosen) return;

    if (chosen.cap < Number(guests.value)) {
      availability.textContent =
        "This table does not have enough seats for your party.";

      tableSelect.value = "";
    } else if (isSampleTableBusy(chosen.id)) {
      availability.textContent =
        "This preferred table is unavailable for the selected sample time.";

      const suggestions = tables.filter(
        table =>
          table.cap >= Number(guests.value) &&
          !isSampleTableBusy(table.id)
      );

      alternatives.textContent = suggestions.length
        ? "Alternative sample tables: " +
          suggestions.slice(0, 3).map(table => table.id).join(", ")
        : "No alternative sample tables found.";

      tableSelect.value = "";
    } else {
      availability.textContent = "Selected table is available.";
      alternatives.textContent = "";
    }
  });

  // Show the allergy text field only when Other is selected.
  document.querySelectorAll('input[name="allergy"]').forEach(control => {
    control.addEventListener("change", () => {
      document
        .getElementById("allergy-other-text")
        .classList.toggle(
          "hidden",
          !document.getElementById("allergy-other").checked
        );

      const none = document.querySelector(
        'input[name="allergy"][value="No known allergies"]'
      );

      if (control.value === "No known allergies" && control.checked) {
        document
          .querySelectorAll(
            'input[name="allergy"]:not([value="No known allergies"])'
          )
          .forEach(item => item.checked = false);
      } else if (control.checked) {
        none.checked = false;
      }
    });
  });

  // Switch between pre-ordering and ordering at the restaurant.
  document.querySelectorAll('input[name="preorder"]').forEach(control => {
    control.addEventListener("change", () => {
      const wantsPreorder = form.elements.preorder.value === "yes";

      document
        .getElementById("preorder-area")
        .classList.toggle("hidden", !wantsPreorder);

      if (!wantsPreorder) {
        selectedItems = {};
      }

      renderPreorderMenu();
      renderOrderSummary();
      updateTotals();
    });
  });

  // Render a separate reservation checklist; this does not replace the Menu page.
  function renderPreorderMenu() {
    const menuBox = document.getElementById("preorder-menu");

    const search = (
      document.getElementById("preorder-search").value || ""
    ).trim().toLowerCase();

    const availableItems = menuItems.filter(item => {
      const categories = Array.isArray(item.category)
        ? item.category.join(" ")
        : (item.category || "");

      const searchableText =
        `${item.name || ""} ${categories}`.toLowerCase();

      return item.available && searchableText.includes(search);
    });

    menuBox.innerHTML = availableItems.map(item => {
      const quantity = selectedItems[item.id] || 0;

      const categories = Array.isArray(item.category)
        ? item.category.join(" / ")
        : (item.category || "");

      const checkboxId = `preorder-item-${item.id}`;

      return `
        <div class="preorder-check-item">

          <div class="preorder-item-top">
            <input
              type="checkbox"
              id="${checkboxId}"
              data-select-item="${item.id}"
              ${quantity > 0 ? "checked" : ""}
            >

            <label class="preorder-item-info" for="${checkboxId}">
              <strong>${item.name}</strong>
              <small>${categories}</small>
            </label>
          </div>

          <div class="preorder-item-bottom">
            <span class="preorder-price">${peso(item.price)}</span>

            <div class="preorder-quantity">
              <button
                type="button"
                data-minus="${item.id}"
                aria-label="Decrease ${item.name}"
              >−</button>

              <output>${quantity}</output>

              <button
                type="button"
                data-plus="${item.id}"
                aria-label="Increase ${item.name}"
              >+</button>
            </div>
          </div>

        </div>
      `;
    }).join("") || "<p class='small-note'>No matching menu items found.</p>";

    // Checkbox selection.
    menuBox.querySelectorAll("[data-select-item]").forEach(checkbox => {
      checkbox.addEventListener("change", () => {
        const id = Number(checkbox.dataset.selectItem);

        if (checkbox.checked) {
          selectedItems[id] = Math.max(1, selectedItems[id] || 0);
        } else {
          delete selectedItems[id];
        }

        renderPreorderMenu();
        renderOrderSummary();
        updateTotals();
      });
    });

    // Increase quantity.
    menuBox.querySelectorAll("[data-plus]").forEach(button => {
      button.addEventListener("click", () => {
        changeQuantity(Number(button.dataset.plus), 1);
      });
    });

    // Decrease quantity.
    menuBox.querySelectorAll("[data-minus]").forEach(button => {
      button.addEventListener("click", () => {
        changeQuantity(Number(button.dataset.minus), -1);
      });
    });
  }

  // Update an item's quantity and refresh the checklist and totals.
  function changeQuantity(id, change) {
    const next = (selectedItems[id] || 0) + change;

    if (next <= 0) {
      delete selectedItems[id];
    } else {
      selectedItems[id] = next;
    }

    renderPreorderMenu();
    renderOrderSummary();
    updateTotals();
  }

  // Display selected items with unit price and line subtotal.
  function renderOrderSummary() {
    const box = document.getElementById("order-summary");

    const rows = Object.entries(selectedItems).filter(
      ([, quantity]) => quantity > 0
    );

    box.innerHTML = rows.map(([id, quantity]) => {
      const item = menuItems.find(
        menuItem => menuItem.id === Number(id)
      );

      return `
        <div class="order-row">
          <span>
            <strong>${item.name}</strong><br>
            ${quantity} × ${peso(item.price)} = ${peso(quantity * item.price)}
          </span>

          <button type="button" data-remove="${id}">
            Remove
          </button>
        </div>
      `;
    }).join("") || "<p class='small-note'>No food or drinks selected yet.</p>";

    box.querySelectorAll("[data-remove]").forEach(button => {
      button.addEventListener("click", () => {
        delete selectedItems[Number(button.dataset.remove)];

        renderPreorderMenu();
        renderOrderSummary();
        updateTotals();
      });
    });
  }

  // Show fee/payment only after menu selection, or show the ₱150 fee for NO pre-order.
  function updateTotals() {
    const wantsPreorder = form.elements.preorder.value === "yes";

    const subtotal = Object.entries(selectedItems).reduce(
      (sum, [id, quantity]) => {
        const item = menuItems.find(
          menuItem => menuItem.id === Number(id)
        );

        return sum + (item ? item.price * quantity : 0);
      },
      0
    );

    const hasItems = subtotal > 0;

    document
      .getElementById("fee-payment-area")
      .classList.toggle("hidden", wantsPreorder && !hasItems);

    const serviceFee = subtotal * 0.06;

    document.getElementById("food-subtotal").textContent =
      peso(subtotal);

    document.getElementById("service-fee").textContent =
      peso(serviceFee);

    document.getElementById("final-total").textContent =
      peso(150 + subtotal + serviceFee);

    return {
      subtotal,
      serviceFee,
      total: 150 + subtotal + serviceFee
    };
  }

  // Search within the reservation checklist only.
  document
    .getElementById("preorder-search")
    .addEventListener("input", renderPreorderMenu);

  // Initial empty state: no menu items and no fee/payment panel until a choice is made.
  renderPreorderMenu();
  renderOrderSummary();
  updateTotals();

  // Validate reservation details and create a reservation receipt.
  form.addEventListener("submit", event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    if (!branch.value || !date.value || !time.value || !tableSelect.value) {
      availability.textContent =
        "Please select a branch, date, time, and available table.";

      return;
    }

    const chosen = tables.find(
      table => table.id === tableSelect.value
    );

    if (!chosen || chosen.cap < Number(guests.value)) {
      availability.textContent =
        "The selected table does not have enough seats for your party.";

      return;
    }

    if (isSampleTableBusy(tableSelect.value)) {
      availability.textContent =
        "Selected table is unavailable. Please choose an alternative.";

      updateTables();
      return;
    }

    if (
      document.getElementById("allergy-other").checked &&
      !document.getElementById("allergy-other-text").value.trim()
    ) {
      alert("Please specify your other allergy.");
      return;
    }

    const wantsPreorder = form.elements.preorder.value === "yes";
    const totals = updateTotals();

    if (wantsPreorder && totals.subtotal === 0) {
      alert(
        "Please select at least one food or drink, or choose NO pre-order."
      );

      return;
    }

    const paymentChoice = form.querySelector(
      'input[name="payment"]:checked'
    );

    if (!paymentChoice) {
      alert(
        "Please select a payment method in the fee and payment section."
      );

      return;
    }

    const allergies = [
      ...form.querySelectorAll('input[name="allergy"]:checked')
    ].map(item => item.value);

    if (allergies.includes("Other")) {
      allergies.push(
        document.getElementById("allergy-other-text").value.trim()
      );
    }

    const booking = {
      reference: "HIR-2026-" + String(Date.now()).slice(-6),

      name: form.elements.name.value,
      branch: branch.value,
      date: date.value,
      time: time.value,

      guests: guests.value,
      table: tableSelect.value,

      allergies: allergies.join(", "),

      items: wantsPreorder
        ? Object.entries(selectedItems)
            .filter(([, quantity]) => quantity > 0)
            .map(([id, quantity]) => {
              const item = menuItems.find(
                menuItem => menuItem.id === Number(id)
              );

              return {
                name: item.name,
                quantity,
                price: item.price,
                subtotal: item.price * quantity
              };
            })
        : [],

      subtotal: totals.subtotal,
      serviceFee: totals.serviceFee,
      reservationFee: 150,
      total: totals.total,
      payment: paymentChoice.value
    };

    // Escape user-entered text before inserting it into the receipt.
    const safe = value =>
      String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char]));

    document.getElementById("receipt").innerHTML = `
      <p class="eyebrow">HIRAYA DINING</p>
      <h2>Reservation Preview</h2>

      <p>
        Booking reference:
        <strong>${safe(booking.reference)}</strong>
      </p>

      ${
        [
          ["Customer", booking.name],
          ["Branch", booking.branch],
          ["Date & time", booking.date + " · " + booking.time],
          ["Guests", booking.guests],
          ["Selected table", booking.table],
          ["Allergies", booking.allergies],
          ["Payment method", booking.payment],
          ["Payment status", "Pending"]
        ]
          .map(([label, value]) => `
            <div class="receipt-line">
              <span>${safe(label)}</span>
              <strong>${safe(value || "—")}</strong>
            </div>
          `)
          .join("")
      }

      <h3>Pre-ordered food and drinks</h3>

      ${
        booking.items.length
          ? booking.items.map(item => `
              <div class="receipt-line">
                <span>
                  ${safe(item.name)} × ${item.quantity}
                  (${peso(item.price)} each)
                </span>
                <strong>${peso(item.subtotal)}</strong>
              </div>
            `).join("")
          : "<p>No pre-order selected.</p>"
      }

      ${
        [
          ["Food and drinks subtotal", booking.subtotal],
          ["Service fee (6%)", booking.serviceFee],
          ["Reservation fee", booking.reservationFee],
          ["TOTAL", booking.total]
        ]
          .map(([label, amount]) => `
            <div class="receipt-line">
              <span>${safe(label)}</span>
              <strong>${peso(amount)}</strong>
            </div>
          `)
          .join("")
      }

      <p class="disclaimer">
        Please note that your reservation is awaiting confirmation.
      </p>
    `;

    document.getElementById("confirmation").classList.remove("hidden");

    document
      .getElementById("confirmation")
      .scrollIntoView({ behavior: "smooth" });

    // Save the reservation record locally so the administrator can manage it.
    try {
      const records = JSON.parse(
        localStorage.getItem("hiraya-demo-reservations") || "[]"
      );

      records.unshift({
        ...booking,
        createdAt: new Date().toISOString(),
        mobile: form.elements.mobile.value,

        email: (
          sessionStorage.getItem("hirayaCustomerEmail") ||
          form.elements.email.value
        ).trim().toLowerCase(),

        requests: form.elements.requests.value,
        duration: form.elements.duration.value,

        status: "Pending",

        changeNotice:
          "Reservation submitted. Waiting for admin confirmation.",

        history: [
          {
            type: "created",
            message: "Reservation submitted",
            at: new Date().toISOString()
          }
        ]
      });

      localStorage.setItem(
        "hiraya-demo-reservations",
        JSON.stringify(records)
      );

      localStorage.setItem(
        "hiraya-last-demo-reservation",
        JSON.stringify(booking)
      );

      window.dispatchEvent(
        new Event("hiraya:reservation-updated")
      );

    } catch (error) {
      /* Local storage may be disabled; the receipt still appears on screen. */
    }
  });

  // Print only the receipt using the print rules in reservation.css.
  document
    .getElementById("print-receipt")
    .addEventListener("click", () => window.print());

  // Done closes the preview and prepares a clean form for the next reservation.
  document
    .getElementById("done-reservation")
    .addEventListener("click", () => {

      form.reset();
      selectedItems = {};

      // Hide optional sections and clear the previous receipt.
      document
        .getElementById("confirmation")
        .classList.add("hidden");

      document
        .getElementById("preorder-area")
        .classList.add("hidden");

      document
        .getElementById("fee-payment-area")
        .classList.add("hidden");

      document
        .getElementById("allergy-other-text")
        .classList.add("hidden");

      document.getElementById("allergy-other-text").value = "";
      document.getElementById("receipt").innerHTML = "";

      // Restore the table prompt and the starting messages.
      tableSelect.innerHTML =
        '<option value="">Select branch first</option>';

      availability.textContent =
        "Select a branch, date, and time to view sample table availability.";

      alternatives.textContent = "";

      // Clear old menu selections and reset the displayed totals.
      renderPreorderMenu();
      renderOrderSummary();
      updateTotals();

      // Return the visitor to the beginning of the reservation form.
      form.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      form
        .querySelector("input[name='name']")
        .focus({ preventScroll: true });
    });
}

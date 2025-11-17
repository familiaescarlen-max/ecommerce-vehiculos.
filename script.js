document.addEventListener("DOMContentLoaded", () => {

    const productsContainer = document.getElementById("productsContainer");
    const searchInput = document.getElementById("searchInput");
    const loadingSpinner = document.getElementById("loadingSpinner");
    const cartCount = document.getElementById("cartCount");
    const cartItemsContainer = document.getElementById("cartItems");
    const cartTotalSpan = document.getElementById("cartTotal");

    const quantityModal = new bootstrap.Modal(document.getElementById("quantityModal"));
    const paymentModal = new bootstrap.Modal(document.getElementById("paymentModal"));
    const cartModal = new bootstrap.Modal(document.getElementById("cartModal"));

    let vehiclesData = [];
    let selectedVehicle = null;

    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    updateCartUI();

    // =========================================================
    // CARGA DE DATOS JSON
    // =========================================================
    async function loadVehicles() {
        try {
            const res = await fetch("https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json");
            vehiclesData = await res.json();
            displayVehicles(vehiclesData);
        } catch (e) {
            productsContainer.innerHTML = `<p class="text-danger">Error al cargar los vehículos.</p>`;
        } finally {
            loadingSpinner.style.display = "none";
        }
    }

    loadVehicles();

    // =========================================================
    // MOSTRAR VEHÍCULOS
    // =========================================================
    function displayVehicles(list) {
        productsContainer.innerHTML = "";

        list.forEach(vehicle => {
            const card = document.createElement("div");
            card.className = "col-md-4 col-sm-6 mb-4";

            card.innerHTML = `
                <div class="card h-100">
                    <img src="${vehicle.imagen}" class="card-img-top viewDetailsBtn" data-codigo="${vehicle.codigo}" loading="lazy">

                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${vehicle.marca} ${vehicle.modelo}</h5>
                        <p class="card-text">${vehicle.categoria}</p>
                        <p class="fw-bold">$${vehicle.precio_venta.toLocaleString()}</p>

                        <button class="btn btn-primary mt-auto addToCartBtn" data-codigo="${vehicle.codigo}">
                            Añadir al Carrito
                        </button>

                        <button class="btn btn-outline-dark mt-2 viewDetailsBtn" data-codigo="${vehicle.codigo}">
                            Ver Detalle
                        </button>
                    </div>
                </div>
            `;

            productsContainer.appendChild(card);
        });
    }

    // =========================================================
    // EVENTO DELEGADO PARA DETALLES
    // =========================================================
    productsContainer.addEventListener("click", (e) => {
        if (e.target.classList.contains("viewDetailsBtn")) {
            const codigo = parseInt(e.target.getAttribute("data-codigo"));
            const v = vehiclesData.find(v => v.codigo === codigo);
            openDetailsModal(v);
        }

        if (e.target.classList.contains("addToCartBtn")) {
            const codigo = parseInt(e.target.getAttribute("data-codigo"));
            const v = vehiclesData.find(v => v.codigo === codigo);
            showQuantityModal(v);
        }
    });

    // =========================================================
    // ABRIR MODAL DETALLES
    // =========================================================
    function openDetailsModal(v) {
        selectedVehicle = v;
        document.getElementById("detailsTitle").textContent = `${v.marca} ${v.modelo}`;
        document.getElementById("detailsImage").src = v.imagen;

        const list = document.getElementById("detailsList");
        list.innerHTML = `
            <li class="list-group-item"><b>Categoría:</b> ${v.categoria}</li>
            <li class="list-group-item"><b>Tipo:</b> ${v.tipo.replace(/🚗|🔧|🔋/g, "")}</li>
            <li class="list-group-item"><b>Año:</b> ${v.anio}</li>
            <li class="list-group-item"><b>Kilometraje:</b> ${v.kilometraje}</li>
            <li class="list-group-item"><b>Precio:</b> $${v.precio_venta.toLocaleString()}</li>
        `;

        document.getElementById("detailsAddToCart").onclick = () => showQuantityModal(v);

        const modal = new bootstrap.Modal(document.getElementById("detailsModal"));
        modal.show();
    }

    // =========================================================
    // MODAL CANTIDAD
    // =========================================================
    function showQuantityModal(vehicle) {
        selectedVehicle = vehicle;
        document.getElementById("quantityInput").value = 1;

        document.getElementById("addToCartBtn").onclick = () => {
            const qty = parseInt(document.getElementById("quantityInput").value);
            if (qty > 0) {
                addItemToCart(vehicle, qty);
            }
            quantityModal.hide();
        };

        quantityModal.show();
    }

    // =========================================================
    // AGREGAR AL CARRITO
    // =========================================================
    function addItemToCart(vehicle, qty) {
        const existing = cart.find(item => item.codigo === vehicle.codigo);

        if (existing) {
            existing.quantity += qty;
        } else {
            cart.push({
                codigo: vehicle.codigo,
                marca: vehicle.marca,
                modelo: vehicle.modelo,
                imagen: vehicle.imagen,
                precio: vehicle.precio_venta,
                quantity: qty
            });
        }

        updateCartUI();
        localStorage.setItem("cart", JSON.stringify(cart));
    }

    // =========================================================
    // ACTUALIZAR UI CARRITO
    // =========================================================
    function updateCartUI() {
        cartItemsContainer.innerHTML = "";
        let total = 0;
        let count = 0;

        cart.forEach(item => {
            const subtotal = item.quantity * item.precio;
            total += subtotal;
            count += item.quantity;

            const p = document.createElement("p");
            p.innerHTML = `
                <img src="${item.imagen}" width="80" class="me-2 rounded">
                <strong>${item.marca} ${item.modelo}</strong>  
                × ${item.quantity}  
                = $${subtotal.toLocaleString()}
            `;
            cartItemsContainer.appendChild(p);
        });

        cartTotalSpan.textContent = total.toLocaleString();
        cartCount.textContent = count;
    }

    // =========================================================
    // BUSCADOR
    // =========================================================
    searchInput.addEventListener("input", () => {
        const query = searchInput.value.toLowerCase();
        const filtered = vehiclesData.filter(v =>
            v.marca.toLowerCase().includes(query) ||
            v.modelo.toLowerCase().includes(query) ||
            v.categoria.toLowerCase().includes(query)
        );
        displayVehicles(filtered);
    });

    // =========================================================
    // PAGO
    // =========================================================
    document.getElementById("checkoutBtn").addEventListener("click", () => {
        paymentModal.show();
    });

    document.getElementById("processPaymentBtn").addEventListener("click", () => {

        generateInvoice();

        cart = [];
        localStorage.removeItem("cart");

        updateCartUI();

        paymentModal.hide();
        cartModal.hide();

        alert("Pago exitoso.");
    });

    // =========================================================
    // GENERAR FACTURA PDF
    // =========================================================
    function generateInvoice() {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();

        pdf.text("FACTURA - GarageOnline", 10, 10);
        pdf.text(`Cliente: ${document.getElementById("payName").value}`, 10, 20);
        pdf.text(`Fecha: ${new Date().toLocaleString()}`, 10, 30);

        let y = 50;
        cart.forEach(item => {
            pdf.text(`• ${item.marca} ${item.modelo} - Cant: ${item.quantity} - Subtotal: $${(item.quantity * item.precio).toLocaleString()}`, 10, y);
            y += 10;
        });

        pdf.save("Factura_GarageOnline.pdf");
    }

});

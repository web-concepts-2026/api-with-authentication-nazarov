// Base URL: https://http-api-1.zavhorodnii.org
// Docs:     https://http-api-1.zavhorodnii.org/doc
"use strict"

const API_URL = "https://http-api-1.zavhorodnii.org/api/products"
const PAGE_SIZE = 10
const productsContainer = document.querySelector("#products")
const statusElement = document.querySelector("#status")
const pagination = document.querySelector("#pagination")
const previousButton = pagination.querySelector("button:first-child")
const nextButton = pagination.querySelector("button:last-child")
const pageInfo = pagination.querySelector(".page-info")

let products = []
let currentPage = 1

function getValue(product, ...keys) {
  for (const key of keys) {
    if (product[key] !== undefined && product[key] !== null) {
      return product[key]
    }
  }
  return undefined
}

function formatPrice(value) {
  if (value === undefined || value === null || value === "") {
    return "Price unavailable"
  }
  const number = Number(value)
  return Number.isFinite(number)
    ? number.toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
      })
    : String(value)
}

function createProduct(product) {
  const name = getValue(product, "name", "title", "productName") ?? "Unnamed product"
  const description = getValue(product, "description", "desc") ?? ""
  const sku = getValue(product, "sku", "SKU", "code") ?? "—"
  const price = Number(getValue(product, "price", "currentPrice", "current_price") ?? 0)
  const oldPrice = getValue(product, "oldPrice", "old_price", "originalPrice", "original_price")
  const rating = getValue(product, "rating", "averageRating", "average_rating")
  const ratingCount = getValue(product, "ratingCount", "rating_count", "reviewsCount", "reviews_count")
  const weight = getValue(product, "weight", "weightKg", "weight_kg")
  const stock = Number(getValue(product, "stock", "stockQuantity", "stock_quantity", "quantity") ?? 0)
  const featured = Boolean(getValue(product, "featured","isFeatured", "is_featured"))
  const discount = Number(getValue(product, "discount", "discountPercent", "discount_percent") ?? 0)
  const onSale = (oldPrice !== undefined && Number(oldPrice) > price) || discount > 0
  const lowStock = stock > 0 && stock <= 5
  const card = document.createElement("li")
  card.className = "product"

  if (featured) card.classList.add("featured")
  if (lowStock) card.classList.add("low-stock")

  const thumb = document.createElement("div")
  thumb.className = "product-thumb"
  const imageUrl = getValue(product, "image", "imageUrl", "image_url", "thumbnail")

  if (imageUrl) {
    const img = document.createElement("img")
    img.src = imageUrl
    img.alt = name
    img.loading = "lazy"
    img.onerror = () => img.remove()
    thumb.appendChild(img)
  }

  const info = document.createElement("div")
  info.className = "product-info"
  const top = document.createElement("div")
  top.className = "product-top"
  const title = document.createElement("h2")
  title.className = "product-title"
  title.textContent = name
  top.appendChild(title)

  if (featured) {
    const label = document.createElement("span")
    label.className = "label label-featured"
    label.textContent = "Featured"
    top.appendChild(label)
  }

  if (onSale) {
    const label = document.createElement("span")
    label.className = "label label-sale"
    label.textContent = discount > 0 ? `-${discount}%` : "Sale"
    top.appendChild(label)
  }

  const desc = document.createElement("p")
  desc.className = "product-desc"
  desc.textContent = description
  const specs = document.createElement("dl")
  specs.className = "product-specs"

  function addSpec(labelText, value) {
    if (value === undefined || value === null || value === "") return
    const item = document.createElement("div")
    const dt = document.createElement("dt")
    const dd = document.createElement("dd")
    dt.textContent = labelText
    dd.textContent = value
    item.append(dt, dd)
    specs.appendChild(item)
  }

  addSpec("SKU", sku)
  if (rating !== undefined) {
    addSpec(
      "Rating",
      `${rating} / 5${ratingCount !== undefined ? ` (${ratingCount})` : ""}`
    )
  }
  if (weight !== undefined) {
    addSpec(
      "Weight",
      `${weight}${typeof weight === "number" ? " kg" : ""}`
    )
  }
  info.append(top, desc, specs);

  const side = document.createElement("div")
  side.className = "product-side"
  const priceElement = document.createElement("p")
  priceElement.className = "price"
  const currentPrice = document.createElement("span")
  currentPrice.textContent = formatPrice(price)

  if (onSale) currentPrice.classList.add("sale")
  priceElement.appendChild(currentPrice)
  if (oldPrice !== undefined && Number(oldPrice) > price) {
    const oldPriceElement = document.createElement("span")
    oldPriceElement.className = "old-price"
    oldPriceElement.textContent = formatPrice(oldPrice)
    priceElement.appendChild(oldPriceElement)
  }

  const stockElement = document.createElement("p")
  stockElement.className = "stock"
  if (stock <= 0) {
    stockElement.textContent = "Out of stock"
  } else if (lowStock) {
    stockElement.classList.add("low")
    stockElement.textContent = `Low stock · ${stock} pcs`
  } else {
    stockElement.classList.add("in-stock")
    stockElement.textContent = `In stock · ${stock} pcs`
  }

  const button = document.createElement("button")
  button.type = "button"
  button.className = "btn btn-primary"
  button.textContent = "Add to wishlist"
  button.addEventListener("click", () => {
    button.textContent =
      button.textContent === "Add to wishlist"
        ? "Added to wishlist"
        : "Add to wishlist"
  })

  side.append(priceElement, stockElement, button)
  card.append(thumb, info, side)
  return card
}

function renderProducts() {
  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE))
  const start = (currentPage - 1) * PAGE_SIZE
  const visibleProducts = products.slice(start, start + PAGE_SIZE)

  productsContainer.replaceChildren(
    ...visibleProducts.map(createProduct)
  )

  statusElement.textContent =
    `Showing ${visibleProducts.length} of ${products.length} products`
  statusElement.classList.remove("error")
  pageInfo.textContent = `${currentPage} / ${totalPages}`
  previousButton.disabled = currentPage === 1
  nextButton.disabled = currentPage === totalPages
}

async function loadProducts() {
  statusElement.textContent = "Loading products..."
  try {
    const response = await fetch(`${API_URL}?page=${currentPage}&limit=${PAGE_SIZE}`)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const result = await response.json()
    products = result.data
    const paginationData = result.pagination
    productsContainer.replaceChildren(...products.map(createProduct))
    statusElement.textContent = `Showing ${products.length} of ${paginationData.total} products`
    pageInfo.textContent =`${paginationData.page} / ${paginationData.totalPages}`
    previousButton.disabled = !paginationData.hasPrev
    nextButton.disabled = !paginationData.hasNext
    } 
    catch (error) {
    console.error("Failed to load products:", error)
    statusElement.textContent = "Failed to load products."
    statusElement.classList.add("error")
  }
}

previousButton.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--
    loadProducts()
  }
})
nextButton.addEventListener("click", () => {
  currentPage++
  loadProducts()
})

loadProducts()
# Appearance of skin and hair

## Skin

- Control pigment, blood, roughness and microstructure independently. Express regional colors, including lips and marks, as changes in melanin or blood. Avoid fixed regional colors.
- Locate regions, marks and masks from landmarks on the person's surface so they follow shape edits.
- Recompute shading in hollows for each pose. Bake only shadows whose cause moves rigidly with the surface. Keep them separate from pigment.

## Texture edits

- Keep prepared readers for built-in layers in the compiler session, keyed by immutable skin, pigmentation, finish, resolution and scalp-hair or attachment base. Track custom attachment factories and the earlier layers they read separately, and keep callbacks out of layer results.
- Reuse prepared chart data and finished maps only while inputs and chart layout agree. Discard transient pixel ownership after painting.
- Decouple independent appearance traits so single-trait edits rebuild only affected maps and match a fresh bake: separate color from relief, keep iris pigment separate from scleral and body pixels (refreshing pigment-derived image IDs and propagating vascular and redness changes across both scleras and shared lid color), and update oiliness reflection strength without allocating a second roughness map.

## Hair

[Fit hair, brows and lashes](hair.md) to the person's surface.

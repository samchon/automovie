# Archetypes and models

## Use an installed model

<!-- @reference Published @automovie/archetypes guide and installed model, motion and rendering declarations. -->

Search `@automovie/archetypes` in the [installed SDK](../development/sdk.md) for families whose contact sites and joint travel serve the action. Keep known dimensions and options fixed across shots. Seed only permitted variation.

## Choose model detail

<!-- @reference IAutoMoviePartUse.detail and IAutoMoviePartLeaf.drawing in @automovie/interface, AutoMovieArchetypeDetail.IOptions, AutoMovieArchetypeDetail.apply and the published construction skill in @automovie/archetypes. -->

Stage the original surfaces at the default `"low"` detail. For shots that need drawn surfaces, set `detail: "high"` on the use of a part, or on the family if it declares a whole model and supports it. Keep the seed and dimensions. State a custom drawing as the `drawing` of its solid. For a whole model, supply the full list to `AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings })`.

[Measure](inspection.md#measures) clearance and contact through the same joint travel in both modes. Compare seeks into holds and back with continuous playback.

## Combine coverings

<!-- @reference AutoMovieArchetypeDressing.layer and AutoMovieArchetypeDressing.draft in @automovie/archetypes and the published garments skill. -->

Include coverings that affect the action in coarse staging. Give each independently worn item its own cut and layer id with `AutoMovieArchetypeDressing.layer`. A sling over a coat can use `AutoMovieArchetypeDrape.draft` as its cut. List each wearer's layers from the skin outward in `AutoMovieArchetypeDressing.draft`.

Follow the garments skill in `node_modules/@automovie/archetypes/AGENTS.md` to declare supports, openings and clearance. Request combined coverage on the dressing, naming the layer ids that may conceal each region. Check the whole dressing in every pose and fastening state shown. Verify each intended reveal stays visible.

## Write a model

<!-- @reference Published @automovie/archetypes package guide, AutoMovieArchetypePart, AutoMovieArchetypeSketch.loft and AutoMovieArchetypeGarment.draft. -->

When no combination of installed variants serves the scene, compose the unlisted object, garment or other covering in the production. Follow the construction or garments skill in `node_modules/@automovie/archetypes/AGENTS.md`.

1. Take dimensions and required views from the subject record. Identify contact sites, moving parts and travel from staged actions.
2. Select parts under [coarse forms](coarse-forms.md) and part [representations](crafting/construction.md#representation) for commissioned detail.
3. Use public primitives such as `AutoMovieArchetypePart.assemble` for an object of joined parts, `AutoMovieArchetypeSketch.loft` for a curved drawing of a solid or `AutoMovieArchetypeGarment.draft` for a cut assembled from cloth pieces. Keep unrelated families separate even if they share a primitive.
4. Declare connections, joints, materials, contact sites and physical inputs. Leave calculations to the compiler.
5. Vary a dimension or placement to verify form, support and contacts in context. [Test](../development/testing.md) and [inspect](inspection.md) the result.

Declare anything taking a time, phase, speed or clock as an [action](../motion/custom-actions.md).

## Missing capability

<!-- @reference Published @automovie/archetypes package guide and declaration boundary. -->

Leave installed packages unchanged. Send the package owner minimal failing settings for valid inputs or the smallest required form for a missing SDK operation.

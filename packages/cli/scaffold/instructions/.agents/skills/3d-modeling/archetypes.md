# Archetypes and models

## Use an installed model

<!-- @reference Published @automovie/archetypes guide and installed model, motion and rendering declarations. -->

Search `@automovie/archetypes` in the [installed SDK](../development/sdk.md) for families whose contact sites and joint travel serve the action. Keep known dimensions and options fixed across shots. Seed only permitted variation.

## Choose model detail

<!-- @reference IAutoMoviePartUse.detail and IAutoMoviePartLeaf.drawing in @automovie/interface, AutoMovieArchetypeDetail.IOptions, AutoMovieArchetypeDetail.apply and the published construction skill in @automovie/archetypes. -->

Stage the original surfaces at the default `"low"` detail. If a shot needs drawn surfaces, set `detail: "high"` where you use the part or on a family that declares a whole model and supports the option. Keep the same seed and dimensions.

For a custom surface, set the solid's `drawing`. For a whole model, pass all drawings to `AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings })`.

[Measure](inspection.md#measures) clearance and contact through the same joint travel in both modes. Compare seeks into holds and back with continuous playback.

## Combine coverings

<!-- @reference AutoMovieArchetypeDressing.layer and AutoMovieArchetypeDressing.draft in @automovie/archetypes and the published garments skill. -->

Include coverings that affect the action in coarse staging.

1. Give each independently worn item its own cut and layer ID with `AutoMovieArchetypeDressing.layer`. A sling over a coat can use `AutoMovieArchetypeDrape.draft` as its cut.
2. List each wearer's layers from the skin outward in `AutoMovieArchetypeDressing.draft`.
3. Declare supports, openings and clearance under the garments skill in `node_modules/@automovie/archetypes/AGENTS.md`.
4. Request combined coverage on the dressing. Name the layer IDs that may conceal each region.

Check the whole dressing in every pose and fastening state shown. Verify coverage and the visibility of every intended reveal.

## Write a model

<!-- @reference Published @automovie/archetypes package guide, AutoMovieArchetypePart, AutoMovieArchetypeSketch.loft and AutoMovieArchetypeGarment.draft. -->

If no combination of installed variants fits, compose the object or covering in the production. Follow the construction or garments skill in `node_modules/@automovie/archetypes/AGENTS.md`.

1. Take dimensions and required views from the subject record. Identify contact sites, moving parts and travel from staged actions.
2. Select parts under [coarse forms](coarse-forms.md) and part [representations](crafting/construction.md#representation) for commissioned detail.
3. Choose a public primitive for each part or assembly. Keep unrelated families separate even if they share a primitive.
4. Declare connections, joints, materials, contact sites and physical inputs. Leave calculations to the compiler.
5. Vary a dimension or placement to verify form, support and contacts in context. [Test](../development/testing.md) and [inspect](inspection.md) the result.

| Form | Example primitive |
| --- | --- |
| Object with joined parts | `AutoMovieArchetypePart.assemble` |
| Curved drawing of a solid | `AutoMovieArchetypeSketch.loft` |
| Garment cut from cloth pieces | `AutoMovieArchetypeGarment.draft` |

Declare anything taking a time, phase, speed or clock as an [action](../motion/custom-actions.md).

## Missing capability

<!-- @reference Published @automovie/archetypes package guide and declaration boundary. -->

Leave installed packages unchanged. Send the package owner minimal failing settings for valid inputs or the simplest form requiring a missing SDK operation.

# Archetypes and models

## Use an installed model

<!-- @reference Published @automovie/archetypes guide and installed model, motion and rendering declarations. -->

Search `@automovie/archetypes` in the [installed SDK](../development/sdk.md) for families whose contact sites and joint travel serve the action. Fix known dimensions and options across shots. Seed only permitted variation.

## Choose model detail

<!-- @reference AutoMovieArchetypeDetail.IOptions, AutoMovieArchetypeDetail.apply and the published construction skill in @automovie/archetypes. -->

Stage the original surfaces at the default `"low"` detail. When the shot needs the drawn surfaces, set `detail: "high"` on a family that offers it. Keep the same seed and dimensions. For custom drawings, supply the full list to `AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings })`.

[Measure](inspection.md#measures) clearance and contact through the same joint travel in both modes. Compare seeks into holds and back with continuous playback.

## Combine coverings

<!-- @reference AutoMovieArchetypeDressing.layer and AutoMovieArchetypeDressing.draft in @automovie/archetypes and the published garments skill. -->

Include each covering that affects the action in coarse staging. Give each independently worn item its own cut and layer id with `AutoMovieArchetypeDressing.layer`. For example, a sling over a coat can use `AutoMovieArchetypeDrape.draft` as its cut. List the layers on one wearer from the skin outward in `AutoMovieArchetypeDressing.draft`.

Follow the garments skill in `node_modules/@automovie/archetypes/AGENTS.md` to declare supports, openings and clearance. Request combined coverage on the dressing with the layer ids that may conceal each region. Check the whole dressing in each pose and fastening state the shot shows. Verify that every intended reveal remains visible.

## Write a model

<!-- @reference Published @automovie/archetypes package guide, AutoMovieArchetypeSketch.loft and AutoMovieArchetypeGarment.draft. -->

When no combination of installed variants serves the scene, compose the unlisted object, garment or other covering in the production. Follow the construction or garments skill in `node_modules/@automovie/archetypes/AGENTS.md`.

1. Take dimensions and required views from the subject record. Identify contact sites, moving parts and travel from staged actions.
2. Select parts under [coarse forms](coarse-forms.md) and part [representations](crafting/construction.md#representation) for commissioned detail.
3. Use public primitives such as `AutoMovieArchetypeSketch.loft` for a curved rigid surface or `AutoMovieArchetypeGarment.draft` for a cut assembled from cloth pieces. Keep unrelated families separate when they share a primitive.
4. Declare connections, joints, materials, contact sites and physical inputs. Leave calculations to the compiler.
5. Vary a dimension or placement to verify form, support and contacts in context. [Test](../development/testing.md) and [inspect](inspection.md) the result.

Declare anything taking a time, phase, speed or clock as an [action](../motion/custom-actions.md).

## Missing capability

<!-- @reference Published @automovie/archetypes package guide and declaration boundary. -->

Leave installed packages unchanged. Report valid-input failures with minimal failing settings, or missing SDK operations with the smallest required form, to the package owner.

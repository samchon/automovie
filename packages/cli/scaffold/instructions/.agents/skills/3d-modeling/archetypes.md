# Archetypes and models

## Use an installed model

<!-- @reference Published @automovie/archetypes guide and installed model, motion and rendering declarations. -->

Search `@automovie/archetypes` in the [installed SDK](../development/sdk.md) for families whose contact sites and joint travel serve the action. Fix known dimensions and options across shots. Seed only permitted variation.

## Choose model detail

<!-- @reference AutoMovieArchetypeDetail.apply in @automovie/archetypes. -->

Use `AutoMovieArchetypeDetail.apply` with `"low"` to stage the original surfaces without building meshes from `drawings`. Choose `"high"` when the shot needs the drawn surfaces. Use the same seed and parameters for both.

[Measure](inspection.md#measures) clearance and contact through the same joint travel in both modes. Compare seeks into holds and back with continuous playback.

## Combine coverings

<!-- @reference AutoMovieArchetypeDressing.layer and AutoMovieArchetypeDressing.draft in @automovie/archetypes and the published garments skill. -->

Include each covering that affects the action in coarse staging. Treat a patch, wrap or drape used to conceal a prop as a layer alongside the clothing. Use `AutoMovieArchetypeDressing.layer` for each independently worn item. Combine inner, middle and outer layers on one wearer with `AutoMovieArchetypeDressing.draft`.

Follow the garments skill in `node_modules/@automovie/archetypes/AGENTS.md` to declare supports, openings, clearance and combined coverage. Check the whole dressing in each pose and fastening state the shot shows. Verify that every intended reveal remains visible.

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

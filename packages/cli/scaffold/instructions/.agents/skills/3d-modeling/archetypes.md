# Archetypes and models

## Use an installed model

<!-- @reference Published @automovie/archetypes guide and installed model, motion and rendering declarations. -->

Search `@automovie/archetypes` in the [installed SDK](../development/sdk.md) by family, matching variant affordances (named interaction sites) to staged reach, support and travel. Fix known dimensions and options, seed only permitted variation and keep choices consistent across shots. [Measure](inspection.md#measures) clearance and contact at drawn frames across moving parts' travel, comparing seeks into holds and back with continuous playback.

## Write a model

<!-- @reference Published @automovie/archetypes package guide, Construction, Garments and Verification. -->

Write a custom model only when no installed variant provides the geometry, controls or contact sites needed. Read `node_modules/@automovie/archetypes/AGENTS.md` first and follow its construction or garment instructions:

1. List dimensions and required views from the subject record, and contact sites, moving parts and travel from staged actions.
2. Select parts under [coarse forms](coarse-forms.md) and part [representations](crafting/construction.md#representation) for commissioned detail.
3. Declare dimensions, parts, connections, joints, materials, contact sites and required physical inputs, leaving calculations to the compiler.
4. Vary a dimension or placement to verify form, support and contacts in context, then [test](../development/testing.md) and [inspect](inspection.md).

A model holds no motion; declare anything taking a time, phase, speed or clock as an [action](../motion/custom-actions.md).

## Missing capability

<!-- @reference Published @automovie/archetypes package guide and declaration boundary. -->

Leave installed packages unchanged. Report valid-input failures with minimal failing settings, or missing SDK operations with the smallest required form, to the package owner.

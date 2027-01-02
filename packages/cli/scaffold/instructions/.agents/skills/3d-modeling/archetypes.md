# Archetypes and models

## Use an installed model

Search `@automovie/archetypes` in the [installed SDK](../development/sdk.md) for families whose contact sites and joint travel serve the action. Keep known dimensions and options fixed across shots. Seed only permitted variation.

## Choose model detail

Stage the original surfaces at `"low"` detail. Choose `"high"` for shots that need drawn surfaces. Keep the same seed and dimensions across both. Follow the [package's construction skill](../development/sdk.md#declarations) for detail inheritance, drawings and seams.

[Measure](inspection.md#measures) clearance and contact through the same joint travel in both modes. Compare seeks into holds and back with continuous playback.

## Combine coverings

Include coverings that affect the action in coarse staging. Follow the [package's garments skill](../development/sdk.md#declarations) for cuts, layers, fastening, supports, clearance and combined coverage.

Check the whole dressing in every pose and fastening state shown. Verify coverage and the visibility of every intended reveal.

## Write a model

If no combination of installed variants fits, compose the object or covering in the production under the [package's construction or garments skill](../development/sdk.md#declarations).

1. Take dimensions and required views from the subject record. Identify contact sites, moving parts and travel from staged actions.
2. Select parts under [coarse forms](coarse-forms.md) and part [representations](crafting/construction.md#representation) for commissioned detail.
3. Compose the model and its scene uses through the package's public builders.
4. In [tests](../development/testing.md), vary a dimension or placement to verify form, support and contacts. [Inspect](inspection.md) the result in context.

| Form | Primitive |
| --- | --- |
| Object with joined parts | `AutoMovieArchetypePart.assemble` |
| Curved drawing of a solid | `AutoMovieArchetypeSketch.loft` |
| Garment cut from cloth pieces | `AutoMovieArchetypeGarmentDraft.draft` |

## Public examples

Write full public names in production declarations, such as `AutoMovieArchetypeMeasure.sum`.

- Measure dimensions with `AutoMovieArchetypeMeasure.sum`.
- Draw a solid with `AutoMovieArchetypeSketch.loft` and `AutoMovieArchetypeFinish.turned`.
- Join and repeat parts with `AutoMovieArchetypePart.assemble` and `AutoMovieArchetypePart.repeat`.
- Draft a covering with `AutoMovieArchetypeGarmentDraft.draft`.
- Compose a template with `AutoMovieArchetypeFrame.part`, `AutoMovieArchetypeShell.part`, `AutoMovieArchetypeChain.link` and `AutoMovieArchetypeSkin.declare`.
- Declare contact sites and mating geometry with `AutoMovieArchetypeContact.of` and `AutoMovieArchetypeFit.pair`. Give the motion author the local frames and travel limits.

A primitive declares one solid or relation and takes matter and look separately. Pass draw expressions unchanged; do not calculate their values in the production.

Slots accept `follows` and `locks` where the template takes a moving slot. A failed mount or missing contact is reported at the slot while the other slots stay.

Declare anything taking a time, phase, speed or clock as an [action](../motion/custom-actions.md).

## Missing capability

For an [SDK repair](../development/sdk.md#sdk-repairs), isolate the failing settings or the simplest form requiring the missing operation.

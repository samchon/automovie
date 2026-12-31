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

## Public primitives

Write `Measure.sum` as `AutoMovieArchetypeMeasure.sum` and expand the other short names the same way.

| Primitive | Operations |
| --- | --- |
| `Measure` | `Measure.sum`, `difference`, `product`, `ratio`, `least`, `greatest` |
| `Draw` | `Draw.limitPositive`, `limitCount`, `limitAngle` |
| `LocalFrame` | `LocalFrame.mirrorSides` |
| `Coupling` | `Coupling.follow`, `stroke`, `screw`, `gear`, `crank`, `swing`, `cam`, `step`, `brake`, `pin`, `hold`, `notch`, `push`, `pawl`, `release`, `unwind`, `freewheel` |
| `Contact`, `Fit` | `Contact.of`; `Fit.pair` |
| `Matter`, `Finish` | `Matter.weighed`, `shared`; `Finish.turned`, `ring`, `eased`, `edged`, `cut`, `plate`, `ribbed` |
| `Outline`, `Plate`, `Block`, `Case` | `Outline.rectangle`, `oval`, `polygon`, `bore`; `Plate.part`, `between`; `Block.part`; `Case.open`, `around`, `flared`, `oval` |
| `Bar`, `Hoop`, `Pull` | `Bar.straight`, `between`, `bent`; `Hoop.whole`, `arc`; `Pull.part` |
| `Turned`, `Taper`, `Blade` | `Turned.solid`, `vessel`, `ball`; `Taper.oval`, `square`; `Blade.single`, `double` |
| `Cord`, `Sheet`, `Net`, `Cushion` | `Cord.round`, `flat`; `Sheet.part`; `Net.part`; `Cushion.part` |
| `Lamp`, `Filling`, `Stream` | `Lamp.part`; `Filling.part`; `Stream.part` |

A primitive declares one solid or relation and takes matter and look separately. Pass draw expressions unchanged; do not calculate their values in the production.

## Public templates

| Template | Operations |
| --- | --- |
| `Frame`, `Posed`, `Course` | `Frame.part`, `Posed.part`, `Course.part` |
| `Shell`, `Leaves`, `Slides` | `Shell.part`, `Leaves.part`, `Slides.part` |
| `Rotor`, `Runner`, `KeyField` | `Rotor.part`, `Runner.part`, `KeyField.part` |
| `HeldTool`, `Chain` | `HeldTool.part`; `Chain.arm`, `growth`, `bodyPlan`, `link` |
| `Tether`, `Flex` | `Tether.part`; `Flex.between`, `from` |
| `Skin` | `Skin.declare` |

Slots accept `follows` and `locks` where the template takes a moving slot. A failed mount or missing contact is reported at the slot while the other slots stay.

Declare anything taking a time, phase, speed or clock as an [action](../motion/custom-actions.md).

## Missing capability

For an [SDK repair](../development/sdk.md#sdk-repairs), isolate the failing settings or the simplest form requiring the missing operation.

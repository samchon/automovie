# Construction

## Shared operations

Declare dimensions, curves, parts, joints and densities through the modeling SDK, and leave algorithms, physical calculations, optimization and checks to the compiler. If the SDK cannot express a requirement, report the missing operation to its owner.

## Representation

Choose the simplest representation that preserves each part's required dimensions, motion and silhouette:

| Representation | The form |
| --- | --- |
| Code CAD | Made of dimensions, such as furniture or a building |
| [Lofted parts](lofting.md) | Sections change along a path, as in a limb or bottle, or several such parts join, as in a body |
| Procedural grammar or scattering | Repeats such as fences or foliage |
| Implicit surfaces such as metaballs | Rounded masses that blend into one rigid part |
| Formula fields, such as displacement | Fine detail over any of these |

Add a control only for a degree of freedom the existing constraints lack.

Apply stylization as separate transforms over the generating curves and parts, and record it as a project decision.

## Generating definition

Give each part one generating definition. Evaluate placements, attachments, weights, UVs and measurements on it before display tessellation. State which geometry supplies mass, collision and contact sites.

## Dimensions

Keep independently measured dimensions independent and cite their source. Prefer labelled dimensions to pixel distances, and calibrate each axis by its own scale bar.

Size a feature on a surface in physical units, never in chart parameters.

### Level of detail

Plan each part by the closest distance a camera sees it from. Drop only relief that leaves the overall shape intact and whose period of feature and gap spans less than two pixels. Carry dropped relief in a normal map or the roughness, or the surface turns glossy.

Keep independently moving parts, pivots, supports, contact surfaces and required clearances at any projected size.

### Segment budget

Omit the segment count of a round form, so that the compiler chooses it. State a count only when the real form has that many sides, an action addresses a numbered segment, the closest view or a contact tolerance needs less than a millimetre of error, or many distant copies would exceed the consumer's limits. Before generating geometry, bound its triangle count within those limits.

## Tests

Test the finished form, not the construction's formulas: the declared continuity of each join, and each input measured at its own site.

A band is the range a seeded form draws one free dimension from, and never limits a stated value. Accept every banded dimension as a parameter that sets it exactly. Test the centre and both ends of each band, one dimension at a time, and verify that each control changes its intended feature.

Check that supported objects still rest on their surfaces with detail off and on.

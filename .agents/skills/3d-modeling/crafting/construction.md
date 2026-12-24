# Construction

## Shared operations

Declare dimensions, curves, parts, joints and densities through the modeling SDK, and leave their algorithms, physical calculations, optimization and checks to the compiler's shared operations. If the SDK cannot express a requirement, report the missing operation to the owner of its SDK service.

## Representation

Choose the simplest representation that preserves each part's required dimensions, motion and silhouette:

| Representation | The form |
| --- | --- |
| Code CAD | Made of dimensions, such as furniture or a building |
| [Lofted parts](lofting.md) | Sections change along a path, as in a limb or bottle, or several such parts join, as in a body |
| Procedural grammar or scattering | Repeats such as fences or foliage |
| Implicit surfaces such as metaballs | Rounded masses that blend into one rigid part |
| Formula fields, such as displacement | Fine detail over any of these |

Apply stylization as separate transforms over the generating curves and parts, and record it as a project decision.

## Parts

Name parts by how the object is assembled and moves, with each moving group on its physical pivot. Define each shared connection once and have both parts consume it.

Give each part one generating definition. Evaluate placements, attachments, weights, UVs and measurements on it before display tessellation.

### Surface correspondence

<!-- @reference AutoMovieExport.IShapePart and the [glTF winding rules](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#meshes). -->

Map duplicates at UV or normal splits to the same physical vertex, so they share its motion and count its mass once.

Carry source coordinates and winding through cuts, reflection and reindexing. Recheck attachments after a topology change, because equal vertex counts and coincident positions cannot identify the surviving face.

## Dimensions

Derive positions from named dimensions and ratios. Keep independently measured dimensions independent, cite their source, and construct and check each at its defined site.

Size a feature on a surface in physical units, never in chart parameters.

### Form tiers

Plan each part by the closest distance a camera sees it from. Drop only relief that leaves the overall shape intact and whose period of feature and gap spans less than two pixels.

Keep independently moving parts, pivots, supports, contact surfaces and required clearances at any projected size.

### Segment budget

Omit the segment count of a round form, so that the compiler chooses it. State a count only when it is part of the design, an action addresses a numbered segment, the closest view or a contact tolerance needs less than a millimetre of error, or many distant copies would exceed the consumer's limits.

## Tests

Test the finished form, not the construction's formulas: closed and continuous surfaces, the declared continuity of each join, and each input measured at its own site.

A band is the range a seeded form draws one free dimension from. Accept every banded dimension as a parameter that sets it exactly. Test the centre and both ends of each band, one dimension at a time, and verify that each control changes its intended feature.

Check that supported objects still rest on their surfaces with detail off and on.

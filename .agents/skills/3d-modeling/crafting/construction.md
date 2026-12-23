# Construction

## Shared operations

Declare dimensions, curves, parts, joints and densities through the modeling SDK, and leave their algorithms, physical calculations, optimization and checks to the compiler's shared operations. This page and the lofting and rigging pages state what to declare and what to verify on the results. If the SDK cannot express a requirement, report the missing operation to the owner of its SDK service.

## Order of work

Build from whole form to local detail, attaching details to the coarser form.

## Representation

<!-- @reference IAutoMovieRevolveProfile and IAutoMovieModelShapeRevolution. -->

Craft a form in code when controlled dimensions, functional parts or a designed silhouette guide it. Choose the simplest representation that preserves each part's required dimensions, motion and silhouette exactly. Before adding a control, identify the required degree of freedom missing under the existing constraints.

| Representation | The form |
| --- | --- |
| Code CAD | Made of dimensions, such as furniture or a building |
| Lofted parts | Sections change along a path, as in a limb or bottle, or several such parts join, as in a body |
| Procedural grammar or scattering | Repeats such as fences or foliage |
| Implicit surfaces such as [metaballs](#metaballs) | Rounded masses that blend into one rigid part |
| Formula fields, such as displacement | Fine detail over any of these |

Build dimensioned primitives, extrusions and sweeps. For rotational symmetry, revolve a radius profile about its axis.

Request Booleans and offsets from the shared operation. Display the construction alongside the result to trace defects.

## Metaballs

<!-- @reference [Blender's compact cubic kernel](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L397-L401) gives the radial falloff. -->

Choose metaballs when moving a rounded mass should reshape its neighbours. Loft the part when a section must keep its profile. Keep a fixed mesh when deformation needs stable vertex identities.

Group only masses that may fuse in one field. Give a removable cap its own field. Use metres for local centres, support radii and grid spacing.

After each edit, request the prepared field through the SDK. Overlapping supports add density. Sample the intended boundary points on the prepared field. The surface lies where density equals one.

Extract each resolution from the same prepared field. Use a failed mesh only for diagnosis. Report the errors.

For missing gaps or branches, refine spacing within budget. Mark features undecided when the budget runs out.

Check for missing branches and unintended bridges at each delivery resolution. Compare the mesh with the field at the narrowest gaps. Apply [form inspection](../inspection.md#measures) to the assembled parts.

## Mass properties

Identify which geometry supplies mass, collision and contact sites.

## Definition and dimensions

### Generating definition

Use one generating definition for paths, sections and parameter directions. Evaluate placements, attachments, weights, UVs, joins and measurements before display tessellation. Measure subdivision geometry on its limit surface.

Measure the triangles themselves where no generating definition exists. That covers a mesh used or generated as it is, an imported mesh's weights and a mesh recovery's fixed source.

### Dimensions

Prefer labelled dimensions to conflicting pixel distances. Calibrate each axis separately using available scale bars. Overlay a metric grid to check detected features against the source.

Derive positions in local frames from named dimensions and dimensionless ratios. Give related curves shared axes, parameters and constraints. Keep independently measured dimensions independent and cite calibration inputs.

Construct and check published measurements at their defined sites.

Size a feature on a surface in physical units through the surface's metric. A feature sized in chart parameters changes size whenever the surface or its layout changes.

## Resolution

Keep dimensions and feature locations independent of tessellation. Allocate primitives by resolution, concentrating samples along silhouettes and high curvature.

When simplifying the generating law, compare at the same mesh resolution. Choose subdivision, cards, instances or detail levels according to the required views and contacts.

On a subdivision surface, place extraordinary vertices where curvature is low. Where the layout allows, keep their valence within one of the scheme's regular valence, such as 3 or 5 around the 4 of Catmull-Clark. Higher valences and clustered poles leave visible pinches on the limit surface.

### Form tiers

Plan each part in one of three form tiers, together with the closest distance a camera sees it from:

| Tier | Parts |
| --- | --- |
| Primary | Overall size and proportions, as in a chair's seat, back and legs |
| Secondary | Local shape or contact surfaces, such as a handle |
| Tertiary | Relief inside a surface, such as seams, grooves or panel lines |

Tertiary features leave each part's overall shape intact.

Keep independently moving parts, pivots, supports, contact surfaces and required clearances at any projected size. A drawer needs its grip and running clearance even when the camera cannot resolve the gap.

For repeating visual detail, the smallest feature and adjacent gap form one period. Require at least two pixels per period at the intended distance to resolve it ([Shannon 1949](https://doi.org/10.1109/JRPROC.1949.232969)).

For a perspective camera with image height $H$ pixels and vertical field of view $\theta$, the image scale in pixels per metre at positive camera depth $d$ is

```math
p=\frac{H}{2d\tan(\theta/2)}.
```

When the part spans several depths, use the depth of its nearest point visible in the shot.

### Segment budget

<!-- @reference Humanoit 6612ede, [accessory admission](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/content/accessories.js#L39-L50). -->

Where a declaration lets you omit the segment count, omit it and the compiler chooses one. Give a count only for a declaration that requires it or where the count is part of the design, such as the six sides of a nut.

For a circle of radius $r>0$, let $e>0$ be the smallest of one pixel footprint $1/p$ and the applicable contact and clearance tolerances, all in metres. Bound the chord error of a full circle with $n$ equal segments by choosing

```math
n\ge\left\lceil\frac{\pi}{2\arcsin\sqrt{\min(e/r,\,1/2)/2}}\right\rceil .
```

The cap keeps at least three sides. Respect the builder's minimum and retain required contact points. For partial arcs, preserve both endpoints and enforce the same chord error.

For example, with `H` 1080, `θ` 50 degrees and `r` 0.25 m, the budget is 17 segments at 5 m and 9 at 20 m.

Before generating geometry, bound the triangle count from the selected resolution, repeats and vertex splits, and keep it within the consumer's limits.

Measure cost at this resolution. Preserve the error budget and functional constraints when simplifying.

## Tests

Audit these invariants over every section and join of the finished form:

- each section is closed and free of self-intersection;
- each surface is continuous;
- each join holds its declared continuity.

Check each input on the finished form at its own definition, such as a measurement taken at its site the way it is defined. A per-part test that recomputes the construction's formulas passes whatever the construction does.

A band is the range a seeded form draws one free dimension from. Accept every banded dimension as a parameter that, when given, sets the dimension to exactly that value instead of drawing it from the seed.

Test the centre and both ends of each band, varying one dimension at a time. Check admission, positive area, attachment and movement. Verify that each control changes its intended feature.

Compare placement bounds and support surfaces with detail off and on. A decorative mesh without mass can still extend the bounds, so check that supported objects still rest on their surfaces and that the form fits its space.

Record with its reason a dimension that moves no rest geometry by design, such as an articulation's limit or a mass property.

## Stylization

Apply stylization as separate transforms over the generating curves and parts, and record it as a project decision.

# Construction

## Representation

Choose a representation for each part by the dimensions, motion and silhouette it must preserve. Optimize each part within that representation.

| Representation | The form |
| --- | --- |
| Code CAD | Made of dimensions, such as furniture or a building |
| Lofted sections | Section changes along an axis, as in a limb or bottle |
| Procedural grammar or scattering | Repeats such as fences or foliage |
| Implicit surfaces | Blended masses that never deform |
| Formula fields, such as displacement | Fine detail over any of these |

Combine methods at shared connections. For a car door, dimension the opening, hinge axis and latch from the body frame. Loft the outer panel to the door rim and attach the trim in the door frame.

Identify which geometry supplies mass, collision and contact sites. Count each part's mass once. With visual detail enabled, check that the hand still meets the handle and the panel and trim clear the body throughout the door's travel.

Build code CAD from dimensioned primitives with extrusion, revolution, sweeps and Boolean operations. Use installed operations or an established kernel for Booleans and offsets. Generate vertices and faces from dimensioned formulas, and draw the construction beside the result to trace defects to their inputs.

## Definition and dimensions

### Generating definition

Use one generating definition for sections, guides, parameter directions or their equivalents. Evaluate placements, attachments, weights, UVs, joins and measurements on that definition, independently of tessellation, and tessellate last for rendering and export. Measure a subdivision surface on its limit surface.

Measure the triangles themselves where no generating definition exists. That covers a mesh used or generated as it is, an imported mesh's weights and a mesh recovery's fixed source.

### Dimensions

Where a drawing, plan or image's labeled dimensions disagree with its pixels, read the labels. An image model can draw a labeled 14 m square 745 px wide and 670 px tall. Derive each axis's scale separately, from a scale bar where the source has one. Read openings and furniture against a metric grid laid over the source, since automatic opening detection can place a door across a room.

Derive positions in local frames from named dimensions and dimensionless ratios. Give related curves shared axes, parameters and constraints. Keep independently measured dimensions independent and cite calibration inputs.

Construct and check published measurements at their defined sites. Correct a misdefined input at its source.

Size a feature on a surface in physical units through the surface's metric. A feature sized in chart parameters changes size whenever the surface or its layout changes.

## Resolution

Let the number of emitted primitives follow the resolution setting, not the number of crafted features. Spend them where the surface curves or forms the silhouette. Keep defining dimensions and feature locations independent of tessellation. A more compact representation of the same form keeps the same mesh. Use parametric surfaces, subdivision, cards, instances or levels of detail where the representation supports them.

On a subdivision surface, place extraordinary vertices where curvature is low and keep them at valence 3 or 5 where the layout allows. Higher valences and clustered poles leave visible pinches on the limit surface.

### Form tiers

Plan each part in one of three form tiers, together with the closest distance a camera sees it from:

| Tier | Parts |
| --- | --- |
| Primary | Overall size and proportions, as in a chair's seat, back and legs |
| Secondary | Local shape or contact surfaces, such as a handle |
| Tertiary | Relief inside a surface, such as seams, grooves or panel lines |

Tertiary features leave each part's overall shape intact.

Keep independently moving parts, pivots, supports, contact surfaces and required clearances at any projected size. A drawer needs its grip and running clearance even when the camera cannot resolve the gap.

For optional visual detail, build a tier only where its smallest feature and the gap to its neighbor together span at least two pixels at that distance. A feature and its gap make one period of the pattern. A period sampled fewer than two times cannot be resolved ([Shannon 1949](https://doi.org/10.1109/JRPROC.1949.232969)).

Let `d` be distance in meters, `θ` vertical field of view and `H` image height in pixels. At that distance, one meter covers `p = H / (2 d tan(θ / 2))` pixels.

### Segment budget

Give a curved section of radius `r` the fewest segments `n` whose chords stray from the arc by at most one pixel footprint. With that footprint `e = 1 / p` meters, `n = ceil(π / acos(1 - e / r))`. Hold the chords along a profile to the same tolerance `e`.

For example, with `H` 1080, `θ` 50 degrees and `r` 0.25 m, the budget is 17 segments at 5 m and 9 at 20 m.

Apply this budget before measuring cost, and reduce further only when measurements justify it.

## Evaluation

Precompute each section or segment's coefficients and derivatives for constant-time evaluation. Invert parameters by lookup or an analytic step. Solve dimensions on the controlled part alone.

## Tests

Test each operator against an analytic oracle, including its declared continuity at joins.

Audit these invariants over every section and join of the finished form:

- each section is closed and free of self-intersection;
- each surface is continuous;
- each join holds its declared continuity.

Check each input on the finished form at its own definition, such as a measurement taken at its site the way it is defined. A per-part test that recomputes the construction's formulas passes whatever the construction does.

A band is the range a seeded form draws one free dimension from. Accept every banded dimension as a parameter that, when given, sets the dimension to exactly that value instead of drawing it from the seed.

Build the form at its middle and at each end of every band, one dimension at a time. Parts detach or stop moving most often at a band's end. Fix every end where the form fails admission or a part loses its area or detaches. Fix also every end where nothing changes that the dimension should change.

Record with its reason a dimension that moves no rest geometry by design, such as an articulation's limit or a mass property.

## Stylization

Apply stylization as separate transforms over the generating curves and parts, and record it as a project decision.

## Order of work

Build from whole form to local detail, attaching details to the coarser form. Cover the whole form and finer regions in every correction round.

Regenerate dependent outputs when their inputs change. Correct faulty representations at their source.

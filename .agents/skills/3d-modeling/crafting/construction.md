# Construction

## Representation

<!-- @reference IAutoMovieRevolveProfile, revolveProfile and AutoMovieCoreViewChain. -->

Choose the simplest representation that preserves each part's required dimensions, motion and silhouette exactly. Optimize each part within that representation. Before adding a control, identify the required degree of freedom missing under the existing constraints.

| Representation | The form |
| --- | --- |
| Code CAD | Made of dimensions, such as furniture or a building |
| Lofted sections | Section changes along an axis, as in a limb or bottle |
| Procedural grammar or scattering | Repeats such as fences or foliage |
| Implicit surfaces such as [metaballs](#metaballs) | Rounded masses that blend into one rigid part |
| Formula fields, such as displacement | Fine detail over any of these |

Combine methods at shared connections. For a car door, dimension the opening, hinge axis and latch from the body frame. Loft the outer panel to the door rim and attach the trim in the moving door's frame. Check that the hand meets the handle and both panel and trim clear the body throughout travel.

Compare placement bounds and support surfaces with detail off and on. Even a decorative mesh without mass can extend a desk's bounds. Check that objects still rest on the intended tabletop and that the desk fits its space.

Build code CAD from dimensioned primitives, extrusions and sweeps. For rotational symmetry, revolve a profile of radius against axial position about the symmetry axis. Use rational quadratic arcs for exact conics. Use installed operations or an established kernel for Booleans and offsets. Generate vertices and faces from the dimensioned formulas. Draw the construction beside the result to trace defects to their inputs.

## Mass properties

<!-- @reference AutoMovieCorePhysicalInertiaTensor.prepareCompute and the parallel-axis theorem. -->

Identify which geometry supplies mass, collision and contact sites. To derive mass, integrate density over the occupied volume, excluding cavities and counting shared material once. For a thin shell use mass per area over its surface.

For positive mass, divide the first mass moment by mass to locate the centre. Derive any required inertia about that centre from the second mass moments. Weight the placed centres of an assembly by mass. Before summing inertias, rotate and shift each tensor to the same frame and origin.

## Metaballs

<!-- @reference AutoMovieCoreMetaball.prepare returns the field for AutoMovieCoreMetaball.IPrepared.extract. [Blender's compact cubic kernel](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L397-L401) gives the radial falloff. -->

Choose metaballs when moving a rounded mass should reshape its neighbours. Loft the part when a section or guide must keep its profile. Keep a fixed mesh when deformation needs stable vertex identities.

Group only masses that may fuse in one field. Give a removable cap its own field. Use metres for local centres, support radii and grid spacing. For an isolated ball of strength 8, set the support radius to `Math.SQRT2 * surfaceRadius`.

Call `AutoMovieCoreMetaball.prepare({ version: 1, balls })` after each edit. Overlapping supports add density. Check the intended boundary points with `sample(point)` on the prepared field. The surface lies where density equals one.

Call `extract({ spacing })` on the same prepared field for each resolution. Check `success` before using the indexed mesh. On failure, report `errors` and keep any returned mesh for diagnosis only. For an unresolved gap or branch, try finer spacing within the work budget. If the budget cannot resolve it, report the feature as unresolved.

Check for missing branches and unintended bridges at each delivery resolution. Compare the mesh with the field at the narrowest gaps. Apply [form inspection](../inspection.md#measures) to the assembled parts.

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

<!-- @reference Humanoit 6612ede, [accessory admission](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/content/accessories.js#L39-L50). -->

For a circle of radius `r > 0`, use the smaller of one pixel footprint `1 / p` meters and any required contact or clearance tolerance as the positive chord error budget `e`. A full circle needs at least `n = ceil(π / (2 asin(sqrt(min(e / r, 0.5) / 2))))` equal segments. The cap keeps at least three sides even at a distance. Respect the builder's minimum and retain required contact points. For partial arcs, keep both endpoints and apply the same error budget to each chord.

For example, with `H` 1080, `θ` 50 degrees and `r` 0.25 m, the budget is 17 segments at 5 m and 9 at 20 m.

Before generating geometry, bound the output from the selected resolution, repeats and vertex splits. Reject counts beyond the consumer's limits before allocation. Compare emitted counts with the bound at the limits.

Measure cost at this resolution. Preserve the error budget and functional constraints when simplifying.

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

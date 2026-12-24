# Inspecting a form

## Measures

Settle these by measurement before looking, through the compiler's form expectation check. Write what has a field into the form's `IAutoMovieFormExpectation` first:

- overall dimensions against the real ones, as its `size`
- clearances and contacts between parts, as its `pairs`
- the number of separate pieces, as its `pieces`
- the triangle count
- open edges and edges that more than two triangles share
- reversed faces, triangles without area and a surface passing through itself

Check the form's box and convex hull as controls. When the expectation accepts either by mistake, add an `empty` point or a `genera` entry that tells the form from it. List the box or hull in `matches` when the form is meant to equal it.

### Contact and clearance

`pairs` measures placed parts. Measure any other clearance or contact, such as one a placement solves for, on each part's transformed vertices, because rest or axis-aligned bounds miss a rotated part's tilted extremes.

Bound how far each collider protrudes beyond or falls inside the surface it represents, and subtract both colliders' errors from the clearance before comparing it with the travel. Separate proxies prove clearance only when they enclose both surfaces. Where a convex hull bridges a recess, check the actual surfaces.

Check fit throughout approach, engagement, travel and release, and subdivide undecided intervals. Test coverage, layer order and retention separately: a lid can clear the rim yet leave the opening exposed.

### Static support

For support under gravity on a level plane, project the assembly's centre of mass onto that plane and measure its signed margin inside the convex hull of the actual contact patches.

On a slope, against a wall or under a sideways load, the contacts must together balance gravity and every applied load, each pushing only outward and within its friction. Report support there as unverified until a check of those forces covers it.

## Coverage

Inspect and correct the form in [correction rounds](../visual-debugging/correction-rounds.md), covering its rest, intermediate, supported extreme and return states and combinations of shape and motion. Look along every silhouette, join, edge and opening for gaps, dents, ridges, steps, jagged edges and thin parts that vanished or merged. Cut sections through obscured joins and cavities. When several comparison landmarks shift together, match the camera and placement before changing the form.

## Construction

Accept the definitions that generate a surface before the surface: a loft's paths and sketch profiles, and each part before it is joined or cut; code CAD's sketches, axes and boolean operands; a procedural rule's skeleton; an implicit surface's primitives; a field's defining curves. Inspect a part whose definitions are accepted together with its neighbors, whether or not unrelated parts are complete.

Draw the construction alone and over the shaded surface, then the surface alone, with joins visible. Distinguish original 2D curves, derived 3D curves, unconnected studies, operands and joins.

## Export

Include a loss report with each export: what was baked, what was omitted and why, and what works only in the editor. Verify it against the file in the recipient's tool. Withhold delivery for any loss the user has not authorized.

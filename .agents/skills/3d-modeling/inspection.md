# Inspecting a form

Capture a form under [capture](../visual-debugging/capture.md) and inspect it with the checks below.

## Measures

<!-- @reference [Kiln's asset review](https://github.com/instruktlabs/kiln/blob/e94c2dd861fe2474af0132783e0580b7bd0105e9/skills/kiln-author-asset/SKILL.md#review-what-matters). -->

Settle these by measurement before looking. Before measuring, write each one that has a field into the form's `IAutoMovieFormExpectation`:

- overall dimensions against the real ones, as its `size`;
- clearances and contacts between parts, as its `pairs`;
- the number of separate pieces, as its `pieces`;
- the triangle count;
- open edges and edges that more than two triangles share;
- reversed faces, triangles without area and a surface passing through itself.

Request the compiler's form expectation check through the SDK. Use compiler measurements and certificates for the physical checks below. Check the form's box and convex hull as controls. When the expectation accepts either by mistake, add an `empty` point or a `genera` entry that tells the form from it. List the box or hull in `matches` when the form is meant to equal it.

The check measures `pairs` on placed parts. Measure any other clearance or contact, such as one a placement solves for, on each part's transformed vertices. A rotated part's rest or axis-aligned bounds miss its tilted extremes.

If parts should touch, inspect the contact and the space around it in the placed configuration. Check whether either surface crosses the other.

Bound how far each collider protrudes beyond or falls inside the surface it represents. Use proxy separation alone to prove clearance only when the proxies enclose both surfaces. Where a convex hull bridges a recess, check contact and penetration on the actual surfaces.

Check fit throughout approach, engagement, travel and release. Compare relative travel with the clearance remaining after both colliders' errors. Subdivide undecided intervals.

For static support under gravity on a level plane, project the assembly's centre of mass onto that plane. Measure its signed margin inside the convex hull of the actual contact patches. A projection on the boundary leaves no margin against tipping.

This test decides nothing on a slope, against a wall or under a sideways load. There, the contacts must together balance gravity and every applied load, each pushing only outward and within its friction. Report support there as unverified until a check of those forces covers it.

Test coverage, layer order and retention separately. A lid can clear the rim yet leave the opening exposed. Remove temporary supports before claiming that an item stays in place.

## Coverage

<!-- @reference [Blender Agent Studio's modeling workflow](https://github.com/ifBars/blender-agent-studio/blob/18330d1556e43278c125a22c6496e7e841d980d8/plugins/blender-agent-studio/skills/blender-modeling-workflow/SKILL.md) aligns comparison views before judging shape. -->

Inspect curves and parts against the reference under [subject coverage](../visual-debugging/capture.md#subject) and [views](../visual-debugging/capture.md#views), ending with the assembled form. Cut sections through obscured joins and cavities.

Then inspect the assembled form in its final appearance at the distance it is used. Cover its motion states: rest, intermediate, supported extremes, return and shape-motion combinations.

When several comparison landmarks shift together, match the camera and placement before changing the form.

## Forms defined by 2D views

Inspect original 2D definitions before accepting loft curves and the surface. Fix all affected definitions in one [correction round](../visual-debugging/correction-rounds.md).

A part whose 2D definitions are accepted goes to the 3D passes with its neighbors, whether or not unrelated parts are complete.

## Construction

Inspect the definitions that generate the surface:

- a loft's paths and sketch profiles, and each part before it is joined or cut;
- code CAD's sketches, axes and boolean operands;
- a procedural rule's skeleton;
- an implicit surface's primitives;
- a field's defining curves.

A mesh without a generating definition has no construction, so these passes take its place:

| Judging | Pass |
| --- | --- |
| Density, seams and how triangles follow form | Edges over shaded surfaces |
| Which way each face points | Front and back faces in different colors |
| Shading breaks | Normals shown as color |

From one camera, draw the construction, or for a mesh each pass above, alone and over the shaded surface, then the surface alone. Do this for every planned selection, with joins visible.

Compare against the reference at each stage. Distinguish original 2D curves, derived 3D curves, unconnected studies, operands and joins. Verify paths and stage in the capture record.

## Export

<!-- @reference AutoMovieExport.admit, IAutoMovieExportReport and [Humanoit's assembly notes](https://github.com/azakhary/humanoit/blob/6612ede220f1366add3ab441c0e4e19cf3812ffe/src/app/export.js#L95-L111). -->

Include a loss report with each export. Use the export decision for each feature to identify what was baked, what was omitted and why, and what works only in the editor. Verify the report against the file in the recipient's tool. Withhold delivery for any loss the user has not authorized.

## Fields judged only for their use

Draw weights, UVs, curvature or raking light only for a required use, under [passes](../visual-debugging/passes.md).

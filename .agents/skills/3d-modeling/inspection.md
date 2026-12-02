# Inspecting a form

Inspect a form under visual debugging with the checks below.

## Measures

<!-- @reference [Kiln's asset review](https://github.com/instruktlabs/kiln/blob/e94c2dd861fe2474af0132783e0580b7bd0105e9/skills/kiln-author-asset/SKILL.md#review-what-matters) shows why a minimum distance of zero can coexist with overlap. -->

Record applicable measures in the form's `IAutoMovieFormExpectation` where it has a field. Measure them before judging appearance:

- overall dimensions against the required ones, as its `size`;
- clearances and contacts between parts, as its `pairs`;
- the number of separate pieces, as its `pieces`;
- the triangle count;
- open or nonmanifold edges against the intended openings and connections;
- reversed faces, triangles without area and a surface passing through itself.

Check the form against the expectation with `AutoMovieEngineGeometry.checkFormExpectation` from `@automovie/engine`. The check also tries the form's box and convex hull, which a useful expectation rejects. When it reports either as loose, add the empty point or genus that tells the form from it. List it in `matches` when the form is meant to equal it.

The check measures `pairs` on placed parts. Measure any other clearance or contact, such as one a placement solves for, on each part's transformed vertices. A rotated part's rest or axis-aligned bounds miss its tilted extremes.

If parts should touch, inspect the contact and the space around it in the placed configuration. Check whether either surface crosses the other.

## Coverage

<!-- @reference [Blender Agent Studio's modeling workflow](https://github.com/ifBars/blender-agent-studio/blob/18330d1556e43278c125a22c6496e7e841d980d8/plugins/blender-agent-studio/skills/blender-modeling-workflow/SKILL.md) aligns comparison views before judging shape. -->

Inspect [selected](../visual-debugging/capture.md#subject) curves and parts against the reference: first alone, then with neighbors that share boundaries or dependencies, then assembled. Use every [view](../visual-debugging/capture.md#views) the form requires.

Then inspect the assembled form in its final appearance at the distance it is used. Cover its motion states: rest, intermediate, supported extremes, return and shape-motion combinations.

When several comparison landmarks shift together, match the camera and placement before changing the form.

## Forms defined by 2D views

Inspect original 2D definitions before accepting loft curves and the surface. Fix all affected definitions in one [correction round](../visual-debugging/correction-rounds.md).

A part whose 2D definitions are accepted goes to the 3D passes with its neighbors, whether or not unrelated parts are complete.

## Construction

For a generated surface, inspect the definitions that make it:

- a curve network's sections, guides and cage;
- code CAD's sketches, axes and boolean operands;
- a procedural rule's skeleton;
- an implicit surface's primitives;
- a field's defining curves.

For an adopted mesh, choose passes that expose the properties under review:

| Judging | Pass |
| --- | --- |
| Density, seams and how triangles follow form | Edges over shaded surfaces |
| Which way each face points | Front and back faces in different colors |
| Shading breaks | Normals shown as color |

To judge a generating definition, use one camera for construction alone, construction over the shaded surface and surface alone. Show joins where the selection depends on them.

Compare each stage with its reference. Distinguish original 2D curves, derived 3D curves, unconnected studies, operands and joins. Verify the displayed paths and stage in the capture record.

## Light and material

Inspect form in clay when material detail hides shape. Judge the final lighting and materials in the beauty render.

## Fields judged only for their use

Judge coarse forms from silhouette and construction. Inspect weights, UVs, curvature or raking light only where they affect the required use, supplied as marks from their owner.

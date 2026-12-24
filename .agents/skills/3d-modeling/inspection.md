# Inspecting a form

## Measures

Settle these by measurement before looking. Write each one that has a field into the form's `IAutoMovieFormExpectation` and request the compiler's form expectation check:

- overall dimensions against the real ones, as its `size`;
- clearances and contacts between parts, as its `pairs`;
- the number of separate pieces, as its `pieces`;
- the triangle count;
- open edges, edges that more than two triangles share, reversed faces, triangles without area and self-intersection.

Check the form's box and convex hull as controls. When the expectation accepts either by mistake, add an `empty` point or a `genera` entry that tells the form from it.

### Contact and support

Measure clearance and contact on the parts as placed, throughout approach, engagement, travel and release. Use proxies alone to prove clearance only when they enclose both surfaces.

For support on a level plane under gravity, measure the margin of the assembly's centre of mass inside the convex hull of its contact patches. On a slope, against a wall or under a sideways load, report support as unverified until a check balances the contact forces within friction.

## Coverage

Inspect the definitions that generate the surface, such as sketch profiles, parts before a join and boolean operands, before accepting the surface. For a mesh without a definition, inspect edges, face orientation and normals instead.

[Capture](../visual-debugging/capture.md) curves and parts against the reference, with sections through obscured joins and cavities. Then inspect the assembled form in its final appearance, at the distance it is used and through its motion states.

When several landmarks shift together, match the camera and placement before changing the form.

## Export

Include a loss report with each export and verify it against the file in the recipient's tool. Withhold delivery for any loss the user has not authorized.

## Fields judged only for their use

Draw weights, UVs, curvature or raking light only for a required use.

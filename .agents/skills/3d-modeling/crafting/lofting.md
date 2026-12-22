# Lofting

Split a form into parts, loft each part through its own sketch profiles, then join and cut the parts with solid operations. Declare them and let a [shared operation](construction.md#shared-operations) build the surface. Choose lofting by [representation](construction.md#representation), and assign parts under [Modularization](../modularization.md).

## Parts

Start a new part where a branch leaves, a feature folds back on itself or the section changes its number of loops. Give an opening or a cavity its own cutter.

Give each part its own path, profiles and number of points. A part needs no correspondence with its neighbours. Run it into the neighbour it joins until the neighbour encloses its end.

## Sketch profiles

Define the path, section planes, frames and stations from independent [dimensions](construction.md#dimensions).

A bone-relative part can take profiles normal to its path, carried by a rotation-minimizing frame. At a bend, turn the plane to bisect it. Verify that neighbouring planes do not cross inside the part.

Draw each profile as one closed 2D curve through a few points, placed at the features that shape the section. Preserve its concavities. Declare its plane and frame map, verify the map, and use each published measurement's prescribed plane.

Align the starting landmark and traversal direction of a part's profiles, then match corresponding points. Carry a groove, crease or valley along the path through the same point of each profile. Trace the lines through corresponding points for unintended twist.

Draw and reflect one half of a symmetric profile, with both endpoints constrained to the symmetry plane.

Keep the smallest set of profiles and points that holds the form. Add a profile where the surface between its neighbours misses the form. Remove a profile or point when the form without it looks the same.

Choose a curve representation that preserves continuity. Distinguish waypoints, control points and evaluated points.

## Profile composition

Compose shared 2D pieces in their declared plane and frame before lofting. Keep the controls, maps and profile correspondence. Preserve components, concavities, holes and topology changes.

Verify exact conversions and the stated bounds of approximations against independent expectations.

## Closed ends

Close an exposed end smoothly over a tip point, matching the wall's slope and curvature. Keep a hidden end inside the part that covers it.

## Joins and cuts

Join parts by union and open recesses by difference. Extend a cutter past the surface it opens.

Give each join and cut one blend radius, sized to the transition the form shows. Keep it smaller than the gap between parts that must stay apart, such as fingers. Keep a declared crease sharp.

Check the combined form at every join and cut:

- each part keeps its own loft beyond the blend radius;
- the result is closed and consistently oriented, without self-intersection;
- no gap is bridged and no thin part is lost;
- the transition shows no dent, ridge or pinch.

Mesh the combined solid once, after every join and cut.

Where two open surfaces meet along a declared boundary instead, supply that boundary once with compatible transverse derivatives, accounting for parameter direction and scale. Check seams, orientation and self-intersections.

Apply C2 or G2 only where promised and report unavailable support.

## Sampling

For physical spacing, place stations by arc length. Equal parameter steps need not cover equal distances.

Match profile spacing to the scale of the part's features. Closer profiles reproduce noise in the source as ripples.

## Fitting and verification

Before fitting, construct each value geometry gives in closed form, such as a frame on the path or a point on the symmetry plane.

Fair all profiles of a part together: keep each point in its plane and let curvature change slowly around the section and along the path. Judge the flow of the surface in clay renders, beside the source with matched cameras where one exists.

Fit named coefficients after registration under matched measurement conditions. Preserve independent dimensions. Check the loft against measured section dimensions. Hold out shapes, sections or views. Check for local regressions.

Check every section at stored precision and keep a margin from the operator's admission limits.

When a fit misses, find what binds it before refitting:

- too few points to express the section;
- too few profiles along the path;
- a constraint that holds the fit off the data;
- a weighting that favors another region.

Keep every correction in the inputs of the fit, such as the split into parts, the planes, the point layout or a constraint, so that fitting again reproduces it. A number tuned by hand on the output is lost at the next fit. When a correct change moves the surface a feature or cutter meets, refit that feature or cutter on the new surface. Never revert the surface to keep a fitted part.

Trace the same observations through sampling, fitting and refinement to the displayed surface. Isolate any downstream loss instead of compensating with shape coefficients. Accept the result through [form inspection](../inspection.md).

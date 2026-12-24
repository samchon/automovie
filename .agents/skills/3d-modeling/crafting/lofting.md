# Lofting

Split a form into parts, loft each part through its own sketch profiles, then join and cut the parts with solid operations.

## Parts

Start a new part where a branch leaves, a feature folds back on itself or the section changes its number of loops. Give an opening or a cavity its own cutter.

Give each part its own path, profiles and number of points, without correspondence to its neighbours. Run it into the neighbour it joins until its skin is buried for more than two blend radii from its end.

## Sketch profiles

Draw each profile as one closed 2D curve through a few points, placed at the features that shape the section. Use the prescribed plane of each published measurement. Keep neighbouring planes from crossing inside the part.

Match the start, direction and corresponding points of a part's profiles. Carry a groove, crease or valley through the same point of each.

Draw one half of a symmetric profile and reflect it.

Keep the smallest set of profiles and points that holds the form. Add a profile where the surface between its neighbours misses the form. Profiles closer than the features reproduce noise in the source as ripples.

## Joins and cuts

Join parts by union and open recesses by difference. Extend a cutter past the surface it opens. Close an exposed end smoothly over a tip point.

Give each join and cut one blend radius, sized to the transition the form shows. Keep it wider than the mesh spacing where the parts meet, and narrower than the smallest fold beside it and the gap between parts that must stay apart, such as fingers. Keep a declared crease sharp.

## Fitting and verification

Construct each value geometry gives in closed form before fitting the rest.

Fair all profiles of a part together, so that curvature changes slowly around the section and along the path. Judge the flow of the surface in clay renders beside the source.

Check the loft against sections or views held out of the fit.

Keep every correction in the inputs of the fit, never on its output, so that fitting again reproduces it. When a correct change moves the surface a feature or cutter meets, refit that feature or cutter. Never revert the surface to keep a fitted part.

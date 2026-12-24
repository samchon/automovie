# Lofting

Split a form into parts, loft each part through its own sketch profiles, then join and cut the parts with solid operations.

## Parts

Start a new part where a branch leaves, a feature folds back on itself or the section changes its number of loops. Give an opening or a cavity its own cutter.

Give each part its own path, profiles and number of points, without correspondence to its neighbours. Run it into the neighbour it joins until the neighbour encloses its end.

## Sketch profiles

Draw each profile as one closed 2D curve through a few points, placed at the features that shape the section. Use the prescribed plane of each published measurement. Keep neighbouring planes from crossing inside the part.

Match the start, direction and corresponding points of a part's profiles. Carry a groove, crease or valley through the same point of each.

Draw one half of a symmetric profile and reflect it.

Keep the smallest set of profiles and points that holds the form. Add a profile where the surface between its neighbours misses the form. Remove a profile or point when the form without it looks the same. Profiles closer than the features reproduce noise in the source as ripples.

## Joins and cuts

Join parts by union and open recesses by difference. Extend a cutter past the surface it opens. Close an exposed end smoothly over a tip point.

Give each join and cut one blend radius, sized to the transition the form shows and smaller than the gap between parts that must stay apart, such as fingers. Keep a declared crease sharp.

Mesh the combined solid once. Check that it is closed without self-intersection, that no gap is bridged and no thin part lost, and that no join shows a dent, ridge or pinch.

## Fitting and verification

Construct each value geometry gives in closed form before fitting the rest.

Fair all profiles of a part together, so that curvature changes slowly around the section and along the path. Judge the flow of the surface in clay renders beside the source.

Check the loft against measured dimensions and against sections or views held out of the fit. When a fit misses, find what binds it, such as too few points or profiles, a constraint or a weighting, before refitting.

Keep every correction in the inputs of the fit, never on its output, so that fitting again reproduces it. When a correct change moves the surface a feature or cutter meets, refit that feature or cutter. Never revert the surface to keep a fitted part.

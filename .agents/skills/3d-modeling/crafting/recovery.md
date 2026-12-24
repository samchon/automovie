# Mesh recovery

Recover coefficients from a fixed mesh and regenerate the model from them, when the form has no source curves and the commission needs what the mesh cannot give, such as a parameter, another resolution or a smooth join to a lofted body. Otherwise keep the mesh and its rig and condition them, because recovery discards the rig. Recover from generated views only with independent evidence of their calibration and recoverability.

Call the recovery package's public API from the project's own code. Use a frozen, normalized mesh segmented by part, and exclude its defects from the fit.

## Sketch profiles

Recover the smallest set of 2D profiles that a [loft](lofting.md) needs to rebuild the form:

1. Split the source into parts and lay a path through each. In a jointed body, run the path along the lines between its joints.
2. Cut the source at planes across each path. Where a cut also crosses a neighbouring part, keep only the run on this part and close the profile inside the neighbour.
3. Draw each cut as a sketch with a few points at the features that shape it.
4. Solve all profiles together against the source, so that the joined parts pass through its visible surface and [fair](lofting.md#fitting-and-verification) curves replace its noise and facets. Never tune single points by hand.

When the source is a reference for a new form, judge the result by its flow and likeness in matched views. Use distances to the source only to find gross misses, because a closer fit also copies its defects.

Recovered coefficients reproduce one shape. To vary it, derive shared [dimensions](construction.md#dimensions) and formulas from them.

## Comparison and correction

Compare the reconstruction with the fixed source in both directions under matching conditions, because source samples reveal a lost branch and replay samples a bridge across a gap. Check component topology and uncovered area as well as distance. Limit claims to observed shapes and views.

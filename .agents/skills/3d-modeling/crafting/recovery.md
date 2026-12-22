# Mesh recovery

Recover coefficients from a fixed mesh and regenerate an internal model from them.

Use a model's existing source curves directly. Where none exist, recover from a fixed mesh for what the mesh cannot give:

- the first [sketch profiles](#sketch-profiles) of a parametric form that starts from a reference mesh;
- a parameter that conditioning cannot vary on the mesh;
- regeneration at another resolution;
- a smooth join to a lofted body;
- an internal model the commission requires in place of the mesh.

Keep a usable mesh and rig when conditioning meets the requirements. Recovery discards the rig, so nearness to the camera, or a deformation that a rig on the mesh can give, is no reason for it.

## Observation and fitting

The recovery package's public types and JSDoc own its inputs, operations, saved formats and diagnostics. Call its public API from the project's own code, and save and publish its artifacts as the project publishes its other files.

Use a frozen, normalized mesh segmented by part. Evaluate triangles under the package's unit, frame, pose and orientation contracts. Record source, components, pose and transform. Convert conventions once and keep registration fixed.

Extract observations algorithmically and fit compact coefficients that preserve parameterization, continuation and shared boundaries. Exclude source defects from the fit.

## Sketch profiles

Recover the smallest set of 2D profiles that a [loft](lofting.md) needs to rebuild the form:

1. Split the source into parts and lay a path through each. In a jointed body, run the path along the lines between its joints.
2. Cut the source at planes across each path. Where a cut also crosses a neighbouring part, keep only the run on this part and close the profile inside the neighbour.
3. Draw each cut as a sketch with a few points at the features that shape it.
4. Solve all profiles together against the source, so that the joined parts pass through its visible surface and [fair](lofting.md#fitting-and-verification) curves replace its noise and facets. Never tune single points by hand.
5. Remove each profile and point whose absence leaves the form looking the same.

When the source is a reference for a new form, judge the result by its flow and likeness in matched views. Use distances to the source to find gross misses, because a closer fit also copies its defects.

## Rounded volumes

<!-- @reference AutoMovieRecoveryObservation.observeMetaballs, AutoMovieRecoveryObservation.metaballComponent, AutoMovieRecoveryReconstruction.reconstructMetaballs and AutoMovieRecoveryReconstruction.compareMetaballs. -->

Fit [metaballs](construction.md#metaballs) with `AutoMovieRecoveryObservation.observeMetaballs` when a closed prop needs local volume edits. Supply one consistently oriented shell per component ID in the same registered millimetre frame. Treat the fitted balls as one possible decomposition. Their IDs do not identify functional controls.

Inspect fit termination and unresolved IDs before saving the artifact as JSON. Replay it with `AutoMovieRecoveryReconstruction.reconstructMetaballs` at the requested spacing in metres. After editing a centre or radius, replay the updated JSON. Report errors on refusal. Inspect each part's extraction diagnostics and name any missing parts in a partial replay.

Call `AutoMovieRecoveryReconstruction.compareMetaballs` against the retained source for each replay.

For a separate curve deliverable, pass each regenerated surface through `AutoMovieRecoveryObservation.metaballComponent` to obtain registered millimetre triples, then `AutoMovieRecoveryObservation.prepareInput` and `AutoMovieRecoveryObservation.observeMesh`. Recompute loop correspondence from the new cuts after every edit. Preserve concavity and report missing domains, holes and unresolved splits. Keep the editable field separately from the curve bundle.

## Independent generation

Reconstruct the surface and displayed construction from the saved coefficients through the recovery API and the compiler's model SDK. Keep the original mesh for comparison.

Recovered coefficients reproduce one shape. To vary it, derive shared [dimensions](construction.md#dimensions) and formulas from them.

## Comparison and correction

In the viewer, compare the reconstruction and its construction with the fixed source under matching conditions, deriving each mesh's normals from its own geometry.

Compare by ID in both directions, checking component topology and uncovered area as well as distance. Source samples reveal a lost branch and replay samples a bridge across a gap. Trace deviations from preparation through display under [form inspection](../inspection.md) and [correction rounds](../../visual-debugging/correction-rounds.md). Check coverage, defects and diagnostics. Limit claims to observed shapes and views.

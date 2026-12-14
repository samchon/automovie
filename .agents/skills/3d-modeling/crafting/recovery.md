# Mesh recovery

Recover coefficients from a fixed mesh and regenerate an internal model from them.

Recover only for what the fixed mesh cannot give:

- a parameter that conditioning cannot vary on the mesh;
- regeneration at another resolution;
- a smooth join to a lofted body;
- an internal model the commission requires in place of the mesh.

Recovery costs the most of any route and discards a usable rig. Nearness to the camera, or a deformation that a rig on the mesh can give, is therefore no reason for it. Keep a usable mesh and rig when conditioning meets the requirements.

## Observation and fitting

The recovery package's public types and JSDoc own its inputs, operations, saved formats and diagnostics. Call its public API, and leave file publication and command dispatch to the project's recovery tool.

Use a frozen, normalized mesh segmented by part. Evaluate triangles under the package's unit, frame, pose and orientation contracts. Record source, components, pose and transform. Convert conventions once and keep registration fixed.

Extract observations algorithmically and fit compact coefficients that preserve parameterization, continuation and shared boundaries. Apply [Lofting](lofting.md) to section families. Exclude source defects from the fit.

## Rounded volumes

Use `AutoMovieRecoveryObservation.observeMetaballs` for editable local volume on a closed prop. Supply one consistently oriented shell per component ID in the same registered millimetre frame. Give a removable cap its own field so its density cannot fuse with the body. An isolated strength-eight element has visible radius equal to its support radius divided by the square root of two.

Save the returned artifact as JSON. Regenerate with `AutoMovieRecoveryReconstruction.reconstructMetaballs` at the requested metre spacing. After changing a centre or radius, regenerate and call `compareMetaballs` against the retained source. Inspect fit termination, extraction findings, component topology and uncovered area in both directions. Check narrow gaps and branches directly. A sampled maximum cannot certify continuous clearance.

For a separate curve deliverable, pass each regenerated surface through `AutoMovieRecoveryObservation.metaballComponent` to obtain registered millimetre triples, then `prepareInput` and `observeMesh`. Recompute loop correspondence from the new cuts after every edit. Preserve concavity and report missing domains, holes and unresolved splits. Keep the editable field separately from the curve bundle.

## Independent generation

Reconstruct the surface and displayed construction from the saved coefficients through the recovery API and the engine and interface model path. Keep the original mesh for comparison.

Recovered coefficients reproduce one shape. An asset that must vary derives shared [dimensions](construction.md#dimensions) and formulas instead.

## Comparison and correction

In the viewer, compare the reconstruction and its construction with the fixed source under matching conditions, deriving each mesh's normals from its own geometry.

Trace deviations from preparation through display under [form inspection](../inspection.md) and [correction rounds](../../visual-debugging/correction-rounds.md). Check coverage, defects and diagnostics. Limit claims to observed shapes and views.

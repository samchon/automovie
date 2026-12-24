# Metaballs

<!-- @reference [Blender's compact cubic kernel](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L397-L401) gives the radial falloff. -->

Choose metaballs when moving a rounded mass should reshape its neighbours. [Loft](crafting/lofting.md) the part when a section must keep its profile. Keep a fixed mesh when deformation needs stable vertex identities.

## Author a field

Group only masses that may fuse in one field. Give a removable cap its own field. Use metres for local centres, support radii and grid spacing.

After each edit, request the prepared field through the SDK. Sample the intended boundary points on it. Overlapping supports add density, and the surface lies where density equals one.

Extract each resolution from the same prepared field. Use a failed mesh only for diagnosis, and report the errors.

At each delivery resolution, compare the mesh with the field at the narrowest gaps, and check for missing branches and unintended bridges. For missing gaps or branches, refine spacing within budget. Mark features undecided when the budget runs out.

Apply [form inspection](inspection.md#measures) to the assembled parts.

## Fit a mesh

<!-- @reference AutoMovieRecoveryObservation.observeMetaballs, AutoMovieRecoveryObservation.metaballComponent, AutoMovieRecoveryReconstruction.reconstructMetaballs and AutoMovieRecoveryReconstruction.compareMetaballs. -->

Fit metaballs when a closed form needs local volume edits. Supply one consistently oriented shell per component in the units and frame the recovery package declares. The fitted balls are one possible decomposition, and their IDs do not identify functional controls.

Inspect the fit's termination and unresolved components before saving it. After each edit, regenerate the surface from the saved fit and compare it with the retained source under [mesh recovery](crafting/recovery.md#comparison-and-correction). Report each refusal and each missing part.

For a separate curve deliverable, observe the regenerated surface as a new source and recompute the loop correspondence after every edit. Preserve concavity and report missing domains, holes and unresolved splits. Keep the editable field separately from the curve bundle.

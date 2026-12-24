# Metaballs

<!-- @reference [Blender's compact cubic kernel](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/blenkernel/intern/mball_tessellate.cc#L397-L401) gives the radial falloff. -->

Choose metaballs when moving a rounded mass should reshape its neighbours. [Loft](crafting/lofting.md) the part when a section must keep its profile, and keep a fixed mesh when deformation needs stable vertex identities.

## Author a field

Group only masses that may fuse in one field. Give a removable cap its own. Overlapping supports add density, and the surface lies where density equals one.

Extract each resolution from the same prepared field. At each delivery resolution, compare the mesh with the field at the narrowest gaps, and check for missing branches and unintended bridges. Refine spacing within budget, and mark features undecided when the budget runs out. Use a failed mesh only for diagnosis.

Apply [form inspection](inspection.md#measures) to the assembled parts.

## Fit a mesh

<!-- @reference AutoMovieRecoveryObservation.observeMetaballs, AutoMovieRecoveryObservation.metaballComponent, AutoMovieRecoveryReconstruction.reconstructMetaballs and AutoMovieRecoveryReconstruction.compareMetaballs. -->

Fit metaballs when a closed form needs local volume edits. Supply one consistently oriented shell per component. The fitted balls are one possible decomposition, and their IDs do not identify functional controls.

Inspect the fit's termination and unresolved components before saving it. After each edit, regenerate the surface from the saved fit and compare it with the retained source under [mesh recovery](crafting/recovery.md#comparison-and-correction). Report each missing part.

For a separate curve deliverable, observe the regenerated surface as a new source and recompute the loop correspondence after every edit. Preserve concavity, report missing domains, holes and unresolved splits, and keep the editable field apart from the curves.

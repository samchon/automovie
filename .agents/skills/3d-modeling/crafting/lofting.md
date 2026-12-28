# Lofting

Loft parts separately, then join and cut them as solids.

## Parts

- Give each part its own path, profiles and number of points.
- Carry a groove or crease through the same point of every profile.
- Use the fewest profiles and points that preserve the form. Extra samples reproduce noise as ripples.
- Bury a joined end in its neighbor for more than two blend radii.

## Joins and cuts

<!-- @reference IAutoMovieConstructionRealization.IMesh in @automovie/interface. -->

- Give each join and cut one blend radius. Use zero where the edge must stay sharp.
- Keep rounds wider than local mesh spacing but narrower than the nearest fold or gap, such as between fingers.
- Let skins cross or separate them beyond the blend radius. Verify the finer mesh resolves the gap without ripples or grooves.
- Keep facing skins distinct, including lips, lids and adjacent fingers.
- Draw a thin feature with cells smaller than its thickness.

## Fitting

- Correct fit inputs, never outputs.
- When a correct change moves a surface, refit the features on it. Never move the surface back.

## Recovery from a mesh

- Recover a mesh only for missing features such as a parameter or smooth join. Recovery discards the rig.
- Use `@automovie/recovery` and exclude mesh defects from the fit.
- Judge a new form by its likeness in matched views. A closer fit also copies the source's defects.
- Compare the result with the mesh in both directions. One direction misses a lost branch or a bridged gap.

# Lofting

Loft each part on its own, then join and cut the parts as solids.

## Parts

- Give each part its own path, profiles and number of points. They need not match its neighbour's.
- Carry a groove or crease through the same point of every profile.
- Use the fewest profiles and points that hold the form. More of them reproduce noise as ripples.
- Bury a joined end in its neighbour for more than two blend radii.

## Joins and cuts

- Give each join and cut one blend radius. Use zero where the edge must stay sharp.
- Keep a round wider than the mesh spacing at the join.
- Keep it narrower than the nearest fold or gap, such as the gap between fingers.

## Fitting

- Correct the inputs of a fit, never its output.
- When a correct change moves a surface, refit the features on it. Never move the surface back.

## Recovery from a mesh

- Recover a mesh only for what it cannot give, such as a parameter or a smooth join. Recovery discards its rig.
- Use `@automovie/recovery`, and leave the mesh's defects out of the fit.
- Judge a new form by its likeness in matched views. A closer fit also copies the source's defects.
- Compare the result with the mesh in both directions. One direction misses a lost branch or a bridged gap.

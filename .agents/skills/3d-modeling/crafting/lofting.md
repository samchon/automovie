# Lofting

Loft parts separately, then join and cut them as solids before meshing.

## Parts

- Draw each part's 2D profiles in its local section planes. Project them into position along its path and loft the corresponding contours. Preserve landmarks, winding and the part's own point count.
- Carry a groove or crease through the same point of every profile.
- Use the fewest profiles and points that preserve the form.
- Bury a joined end in its neighbor for more than two blend radii.

## Joins and cuts

- Evaluate the actual union or difference before meshing, preserving operand order, grouping and side. Unite the contributing volumes; for a difference, subtract the cutters from the designated material. Keep independent moving solids separate.
- Give each join and cut one blend radius. Use zero where the edge must stay sharp.
- Keep rounds wider than local mesh spacing and narrower than the nearest fold or gap.
- Allow skins to cross, or separate them by more than the blend radius. For separated skins, verify that the finer mesh resolves the gap without ripples or grooves.
- Keep skins that face each other across a gap distinct.
- Draw a thin feature with cells smaller than its thickness.
- Check sections through the inputs and result. Verify both the retained and removed material. Never infer a solid operation from coincident edges, overlapping meshes or smoothed normals.

## Fitting

- Correct fit inputs, never outputs.
- When a correct change moves a surface, refit the features on it. Never move the surface back.

## Recovery from a mesh

- Recover a mesh only when the source lacks required editable structure. Treat the recovered mesh as unrigged.
- Use `@automovie/recovery` and exclude mesh defects from the fit.
- Judge the new form's likeness in [matched views](../../visual-debugging/comparison.md#matched-cells). Check whether a closer fit reproduces defects in the source mesh.
- Compare the result with the mesh in both directions: check the result for lost branches and the mesh for bridged gaps.

# Lofting

Continue a loft through corresponding profiles of one part. Where separate solids meet to form one body or a cut, evaluate the actual union or difference before meshing.

## Parts

- Draw each part's 2D profiles in its local section planes. Project them into position along its path and loft the corresponding contours. Preserve landmarks, winding and the part's own point count.
- Carry a groove or crease through the same point of every profile.
- Use the fewest profiles and points that preserve the form.
- Keep facing skins distinct, including lips, lids and adjacent fingers.

## Solid joins and cuts

- Preserve operand order, grouping and side. Unite the contributing volumes. For a difference subtract the cutters from the designated material. Keep independent moving solids separate.
- Give each join and cut one blend radius. Use zero where the edge must stay sharp.
- Bury a joined end in its neighbor for more than two blend radii.
- Keep rounds wider than local mesh spacing but narrower than the nearest fold or gap, such as between fingers.
- Let skins cross or separate them by more than the blend radius. For separated skins, verify that the finer mesh resolves the gap without ripples or grooves.
- Draw a thin feature with cells smaller than its thickness.
- Check sections through the inputs and result. Verify both the retained and removed material. Never infer a solid operation from coincident edges, overlapping meshes or smoothed normals.

## Fitting

- Correct fit inputs, never outputs.
- When a correct change moves a surface, refit the features on it. Never move the surface back.

## Recovery from a mesh

- Recover a mesh only for missing features such as a parameter or smooth join. Treat the recovered mesh as unrigged.
- Use `@automovie/recovery` and exclude mesh defects from the fit.
- Judge the new form's likeness in [matched views](../../visual-debugging/comparison.md#matched-cells). Check whether a closer fit reproduces defects in the source mesh.
- Compare the result with the mesh in both directions for lost branches and bridged gaps.

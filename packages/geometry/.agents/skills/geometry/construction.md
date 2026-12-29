# Construct a shape

Use the generating law as the reference for the shape. A mesh, sampled ring or hull can lose trim, orientation or exact position.

Read face height from its stated dimension. Subtracting and adding a thickness can change the rounded height.

Keep shared geometry in the part's frame. Reverse face winding when a transform reverses orientation.

## Joins and trims

- Apply operators in authored order.
- Include every face a join can intersect, even one published after the previous evaluation.
- Combine solids by signed distance when they can touch tangentially or coincide. The contact may have no intersection curve to trace.
- Discard every vertex, seam and extremum introduced by a rejected join.

## Published geometry

- Measure each removed sample against its replacement chord. An angle limit alone can miss a shallow ridge.
- Record provenance before compacting the rows it identifies. Trace each witness to its occurrence and source face.
- Compute extrema over published rows only.
- [Verify the final geometry](../verification/meshes.md) against the generating law after all joins and trims.

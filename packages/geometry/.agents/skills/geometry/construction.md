# Construct a shape

Use the generating law as the reference for shape, trim, orientation and exact position.

Read face height from its stated dimension without subtracting and adding a thickness.

Keep shared geometry in the part's frame. Reverse face winding when a transform reverses orientation.

## Joins and trims

- Apply operators in authored order.
- Include every face a join can intersect, even one published after the previous evaluation.
- Combine solids by signed distance when they can touch tangentially or coincide, even without an intersection curve.
- Discard every vertex, seam and extremum introduced by a rejected join.

## Published geometry

- Measure each removed sample against its replacement chord even when the angle meets its limit.
- Record the origin of each row before compaction. Trace each witness to its occurrence and source face.
- Compute extrema over published rows only.
- [Verify the final geometry](../verification/meshes.md) against the generating law after all joins and trims.

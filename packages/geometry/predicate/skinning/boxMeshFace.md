# src/skinning/boxMeshFace.ts#boxMeshFace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryMeshFollow.box.face` references `boxMeshFace`, which calls `boundMeshFace` in `src/internal/mesh-follow/operations/boundMeshFace.ts`. The refit callback in Physics's `src/internal/garment-carry/prepareGarmentTouch.ts` requests the current bounds of a retained face with the existing index.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One face gives three lower coordinates, three upper coordinates, a centre and its input ordinal. No other face or mass is read.
- Shape construction: Applied. Three indices and nine coordinates are loaded once into scalars and reused for both extrema. Repeating the loads for the upper bound would add nine reads.
- Spatial queries: Applied. Each coordinate of a point on the triangle is a convex combination of its three corner coordinates. The returned extrema therefore enclose the whole face, including a collapsed edge.
- Coupling: Inapplicable. No neighboring face contributes to these extrema.
- Numerical decisions: Applied. `boundMeshFace` uses `midpoint` from `src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts` once per axis. Adding first preserves equal minimum subnormals. If addition overflows, adding the two halves instead gives a finite centre even for a plane at the largest finite coordinate. Bounds use comparisons alone.
- Approximation: Inapplicable. No curved surface is inferred between vertices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call creates one entry and no tree. `prepareGarmentTouch` passes the original face to the refit callback so moving a vertex changes bounds without reordering the sheet. The entry reads no appearance or mass fields and has no retained state across calls.

- satisfied: true

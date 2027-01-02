# src/skinning/mesh-follow/measure.ts#measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/measureMeshFace.ts` projects one point onto one indexed triangle. The anchored branch of `prepareMeshFollow` consumes the squared distance and shares written into caller storage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Three indices and nine coordinate values give one squared distance and three weights. No square root is needed for a squared cutoff.
- Shape construction: Inapplicable. The three corners already exist.
- Spatial queries: Applied. `src/internal/triangle-geometry/closestPointOnTriangle.ts` selects a vertex, an edge projection or the interior projection. Degenerate triangles fall back to edges. No hierarchy nodes are visited.
- Coupling: Applied. The same region decision supplies the weights and distance. Independent searches for each would repeat the projection.
- Numerical decisions: Reviewed. The direct path rescales extreme differences and calls `projectTriangleGrid` for ambiguous signs. The projection's stated squared error is 2^-40 times the square of the component sum of AB, AC and AP. Geometry's hierarchy search uses `prepareMeshDistance` to refine overlapping intervals.
- Approximation: Applied. The distance here is a rounded witness. Physics now uses localMeshPlace through prepareGarmentTouch.near. When the folded square 1/(1+2^-56) rounds to one, prepareMeshDistance.compare subtracts cross products of exact fractions on overlap. A true equality passes to the ordinal comparison. The caller never ranks the returned rounded witnesses itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller supplies the shares buffer. `prepareMeshFollow` reuses one buffer across anchored points and `prepareGarmentTouch.near` saves the winning shares before the next projection. A new coordinate table is read directly with the original indices. No geometry builds or retained cross-call scratch are needed.

- satisfied: true

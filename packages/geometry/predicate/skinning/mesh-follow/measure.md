# src/skinning/mesh-follow/measure.ts#measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` forwards its arguments to `src/internal/mesh-follow/operations/measureMeshFace.ts#measureMeshFace`, writing barycentric shares into the caller's buffer and returning squared distance to the face. It handles every admitted triangle query and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the barycentric shares and squared distance to the triangle are produced.
- Shape construction: No shape is constructed; shares are computed from triangle vertex coordinates.
- Spatial queries: The closest point on the triangle is evaluated directly in the plane with edge clamping.
- Coupling: Barycentric shares and squared distance are coupled in one projection so the witness reproducibility matches the reported distance.
- Numerical decisions: Projection and distances use binary64 arithmetic on the supplied face vertices; no tolerance is applied.
- Approximation: The witness is exact for the triangle up to binary64 rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function writes into supplied buffers and retains no cache; repeated calls with equal inputs recompute identically.

- satisfied: true

# src/internal/mesh-follow/operations/boxMeshFace.ts#boxMeshFace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`boxMeshFace` forwards its full parameter list and return value to `src/internal/mesh-follow/operations/boundMeshFace.ts#boundMeshFace`, which bounds one retained indexed triangle's three corners for a sheet refit. The wrapper adds no geometry, accepts every call admitted by the helper, and performs no volume, mass or inertia calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the face bounds, centre and ordinal requested by a sheet refit are produced; no unrelated property is computed.
- Shape construction: The helper reads the three corners once and derives the same bounds as the indexed triangle; the wrapper constructs nothing.
- Spatial queries: No spatial search is performed; only the face's own three corners are read.
- Coupling: The operation delegates the whole calculation to one owner so bounds and ordinal stay coupled.
- Numerical decisions: Numeric work is exactly the helper's; the forwarding call performs none itself.
- Approximation: No approximation is introduced by the wrapper; results are the forwarding helper's exact corner-derived values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The wrapper allocates no table and keeps no state; every call delegates directly to `boundMeshFace` in `src/internal/mesh-follow/operations/boundMeshFace.ts`. No hidden cache is introduced by the public boundary.

- satisfied: true

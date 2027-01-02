# src/skinning/mesh-follow/local.ts#local

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`local` forwards its arguments to `src/internal/mesh-follow/localMeshPlace.ts#localMeshPlace`, descending incident faces from a retained face without crossing disconnected sheets, using a caller mark array and fresh stamp. It covers every admitted sheet navigation and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered local face traversal result is produced.
- Shape construction: No shape is constructed; traversal reads existing face adjacency.
- Spatial queries: Descent follows incident faces within one sheet; equal gaps prefer earlier face order and offsets affect ordering only.
- Coupling: Caller mark buffer, stamp and face adjacency are coupled so revisits are skipped without allocating a visited set.
- Numerical decisions: Gap comparisons use binary64 with documented tie preference for earlier faces.
- Approximation: No approximation is introduced beyond prepared face gap measures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The wrapper adds no state; the caller-owned mark array is reused across traversals using a fresh nonzero stamp, and no hidden cache exists.

- satisfied: true

# src/skinning/mesh-follow/box.ts#box

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`box` forwards its arguments to `src/internal/mesh-follow/operations/boxMeshSheet.ts#boxMeshSheet`, indexing retained sheet faces by their neutral axis-aligned bounds. It handles every admitted sheet and the namespace also exposes `box.face` as a direct reference to `boxMeshFace`; no volume, mass or inertia is calculated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the face-to-bounds index for the sheet is produced.
- Shape construction: Bounds are computed per retained indexed triangle from its three corners without building new geometry.
- Spatial queries: The resulting index supports neutral-bounds lookups; construction itself reads each face once.
- Coupling: Face bounds and face ordinal are coupled by the helper so lookups map to retained cells.
- Numerical decisions: Bounds use the corner coordinate extrema in binary64 without tolerance expansion.
- Approximation: Bounds are exact axis-aligned enclosures of the retained faces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds the index once from the supplied sheet and returns it for reuse; no module-level cache exists, and `box.face` reuses the same helper without copying.

- satisfied: true

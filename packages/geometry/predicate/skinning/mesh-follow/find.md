# src/skinning/mesh-follow/find.ts#find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`find` forwards its arguments to `src/internal/mesh-follow/operations/findMeshPlace.ts#findMeshPlace`, finding the nearest face below an exclusive squared-distance limit and breaking ties by face order. It handles every admitted sheet query and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the nearest face placement within the squared-distance limit is produced.
- Shape construction: No shape is constructed; triangle geometry is read from the supplied sheet.
- Spatial queries: Faces are compared by exact squared distance or via the prepared index, with ties resolved by earlier face order and the exclusive limit.
- Coupling: Distance measure and face identity are coupled so the returned witness lies on the nearest face.
- Numerical decisions: Squared distances are compared in binary64; the limit is exclusive as documented.
- Approximation: The result is exact for the sheet triangles without smoothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The lookup reads supplied sheet data or a prepared index without caching across calls; no hidden cache is created by the wrapper.

- satisfied: true

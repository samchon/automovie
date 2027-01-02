# src/skinning/mesh-follow/box.ts#box

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`box` delegates to `src/internal/mesh-follow/operations/boxMeshSheet.ts`. Physics's `prepareGarmentCarrying` supplies a neutral sheet and positions. Geometry returns a static hierarchy indexed by retained face. Collision response belongs to Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. F retained faces produce F entries with no normals, skin weights or mass.
- Shape construction: Applied. `boxMeshSheet` calls `boundMeshFace` in `src/internal/mesh-follow/operations/boundMeshFace.ts` directly for each ordinal. Holding the nine coordinates for both extrema takes 9F coordinate reads. Two independent scans of the same corners would take 18F.
- Spatial queries: Applied. `src/internal/mesh-query-hierarchy/buildMeshQueryHierarchy.ts` takes componentwise extrema over entries and child bounds. A descendant corner lies inside every ancestor. Partition order does not renumber faces.
- Coupling: Applied. Bounds depend only on the three vertices of each face. No joint or pose solve is needed.
- Numerical decisions: Applied. Each entry copies its extrema and calls `src/internal/scalar-arithmetic/scalarArithmetic/midpoint.ts` on three pairs. If their sum overflows, both operands have magnitude large enough for exact halving. This keeps partition centres finite without changing any bound. The hierarchy uses no exact projection predicates at construction.
- Approximation: Inapplicable. The boxes enclose the supplied planar triangles directly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareGarmentCarrying.ts` in Physics's `src/internal/garment-carry` builds the neutral hierarchy once and passes it to binding. `prepareGarmentTouch.ts` uses a separate working hierarchy for changing coordinates. Passing the neutral root into `prepareMeshFollow` saves one build per binding. A new connectivity table requires a matching root.

- satisfied: true

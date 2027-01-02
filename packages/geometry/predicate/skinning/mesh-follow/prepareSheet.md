# src/skinning/mesh-follow/prepareSheet.ts#prepareSheet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/mesh-follow/operations/prepareMeshSheet.ts` indexes an indexed triangle surface by vertex incidence. Physics's `prepareGarmentCarrying` passes the result to both hierarchy construction and surface binding. Retained face numbers remain distinct from source triangle ordinals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The operation reads only source indices and vertex count. It reads zero coordinates and performs no mass aggregation.
- Shape construction: Applied. Repeated-row triangles contribute no incidence entries. For K retained triangles the compressed table contains 3K incident references and V+1 offsets. `ordinals` records the source index before compaction.
- Spatial queries: Applied. Looking up a vertex of degree d reads d references instead of scanning K triangles. The stable fill loop keeps input order for ties.
- Coupling: Applied. One undirected edge count supplies both rim vertices and free opposite sides. The first edge reaching three uses records its source face.
- Numerical decisions: Applied. `src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts` selects one representation per sheet. When V² is safe the largest possible key is V²−1. Otherwise a delimiter separates the integer endpoints. Both passes order each pair, and rim marking uses the original endpoints directly. No key decoding or floating-point equality of positions is needed.
- Approximation: Inapplicable. Incidence uses row identity without a geometric weld tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one connectivity table. `prepareMeshFollow` accepts that table unchanged. Pose edits can reuse it because no coordinate enters the edge keys. A change to row count or triangle order requires new incidence and ordinal arrays. No table is looked up by object identity outside this preparation.

- satisfied: true

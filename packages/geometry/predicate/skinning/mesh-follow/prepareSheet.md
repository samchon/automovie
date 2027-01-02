# src/skinning/mesh-follow/prepareSheet.ts#prepareSheet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSheet` forwards its arguments to `src/internal/mesh-follow/operations/prepareMeshSheet.ts#prepareMeshSheet`, indexing incident faces while retaining original ordinals after repeated-row faces are skipped. It serves every admitted indexed triangle sheet and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared sheet with incident-face index and retained original ordinals is produced.
- Shape construction: Vertex welding and face adjacency are built from supplied indices and positions once; no new surface geometry is generated.
- Spatial queries: The index maps topology to incident faces for later local searches rather than running a global spatial query.
- Coupling: Welded vertex identity and original face ordinal are coupled so skipped repeated-row faces do not shift retained ordinals.
- Numerical decisions: Vertex welding uses the shared mesh welding law; indices are exact integer mappings.
- Approximation: No approximation beyond the sheet's admitted welding/triangle representation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sheet index is built once per call and returned for reuse by later follow operations; no module-level cache exists.

- satisfied: true

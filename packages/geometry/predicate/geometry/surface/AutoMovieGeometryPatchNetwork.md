# src/geometry/surface/AutoMovieGeometryPatchNetwork.ts#AutoMovieGeometryPatchNetwork.build

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`build` forwards the patch network input to `src/internal/patch-network/buildPatchNetwork.ts#buildPatchNetwork`, sampling shared border curves once, filling patch interiors and refining all patches together. It owns shared patch-network meshing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests adjusted curve counts, shared vertex table and faces, or a finding; borders are sampled once and refinement applies across all patches together via shared vertices.
- Shape construction: Patch disks are filled into one vertex table/faces with corners, curve samples and interior points; `holds` resizes connected boundary paths to requested lengths and optional `free` allows one more interval to close odd boundaries.
- Spatial queries: Inapplicable; parametric patch filling/refinement using shared curves rather than spatial pruning.
- Coupling: Corners, curve controls/counts, side directions/reversals and holds are coupled in topology validation and refinement; invalid topology, singular interior or unheld length within `1e-9 m` return findings.
- Numerical decisions: Binary64 patch interpolation/filling and length-holding tolerance (`1e-9 m`) in `buildPatchNetwork.ts`.
- Approximation: Patch interior filling follows the declared network interpolation and refinement; invalid/singular/unheld cases return failures instead of malformed meshes.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; border samples and shared vertex table are built once within the call and returned; no global cache.
- satisfied: true

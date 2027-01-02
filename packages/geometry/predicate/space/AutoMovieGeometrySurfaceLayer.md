# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/surface-marks/prepareSurfaceLayer.ts#prepareSurfaceLayer`, computing the depth of matter over a triangle surface across the supplied time rows under repose, patches, lays, presses and leaves. It handles every admitted surface and material history, builds only surface matter depth and returns findings for impossible geometry; it computes no body mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the bearing surface, depth reader, laid and taken cubic-metre totals are produced.
- Shape construction: The surface is subdivided where needed to show patches and lays; heap heights are solved from volume under the repose slope and surface slope.
- Spatial queries: Patches cover round places; presses and lays affect touched triangles and heaps by local adjacency without global spatial search.
- Coupling: Laid volumes, solid removal, patch depths and slope-driven spreading are coupled in one height solve so volume totals match column depths.
- Numerical decisions: Triangle volumes and heap balances use binary64; impossible repose, steep heaps or excessive triangle counts produce errors rather than clamped fake results.
- Approximation: Matter between triangle corners varies linearly by row interpolation; round heaps are represented by triangulated cones on the surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The entire time-indexed matter state is prepared once and returned with a reader that reuses the prepared mesh and depths; no module-level cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.read` declares reading the matter depth over each corner at a second, implemented by `src/internal/surface-marks/prepareSurfaceLayer.ts#prepareSurfaceLayer`. It accepts any admitted second and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the per-corner depth array at the requested second is produced.
- Shape construction: No shape is constructed; depths derive from the prepared per-row state.
- Spatial queries: No spatial query is performed; the reader evaluates stored row data.
- Coupling: The depth reader is coupled to the prepared triangle state and laid/taken totals.
- Numerical decisions: Depth interpolation between rows uses binary64 then outputs Float32Array values as documented.
- Approximation: Between rows depths vary linearly; output precision is binary32 as declared by the return type.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader reuses the prepared mesh and per-row state across probes without rebuilding; no hidden cache is introduced.

- satisfied: true

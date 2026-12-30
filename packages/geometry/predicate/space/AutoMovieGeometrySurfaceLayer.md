# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySurfaceLayer.IPrepared.read](../../src/space/AutoMovieGeometrySurfaceLayer.ts) samples the prepared layer depths in [prepareSurfaceLayer](../../src/internal/surface-marks/prepareSurfaceLayer.ts). The same clock works for a deepening deposit and a receding layer.

The [public control](../../src/space/AutoMovieGeometrySurfaceLayer.test.ts#L112) is `src/space/AutoMovieGeometrySurfaceLayer.test.ts#reuses prepared rows across read probes with boundary clamping, zero source rereads and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Copy constant slots and update only dynamic ones. No source meshes, intersections or volume solves are needed.
- Shape construction: Output is one Float32 depth per retained corner. Static positions, normals and indices stay with the preparation.
- Spatial queries: The lookup is temporal. [prepareSurfaceClock](../../src/internal/surface-marks/prepareSurfaceClock.ts) keeps a changed row and its predecessor because only the interval before a change can vary.
- Coupling: A track holds its last depth until the next adjacent changing row. Interpolate only that interval and clamp outside the clock.
- Numerical decisions: An upper bound includes changes at equality. Halving both endpoints prevents an opposite-sign clock span from overflowing.
- Approximation: Linear depth is the authored law. Conversion to Float32 rounds each output. A bound for final displaced positions is outstanding.

For c kept slots, d dynamic tracks and k changed rows the reader copies c values, searches at most 2k clock keys and searches d tracks. Constant material takes no searches. Independent dense-row comparisons and source read counts are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared base and tracks own all temporal state. A probe allocates only its output and lookup result and does no mesh or index builds. A changed deposit can affect later depths. Retained edit and undo work is unobserved.

- satisfied: false

# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySurfaceLayer.prepare](../../src/space/AutoMovieGeometrySurfaceLayer.ts) assembles corner depths, laid and removed volumes, and the active triangles via [prepareSurfaceLayer](../../src/internal/surface-marks/prepareSurfaceLayer.ts). Patches, poured material and blades share the receiving surface.

The [public control](../../src/space/AutoMovieGeometrySurfaceLayer.test.ts#L75) is `src/space/AutoMovieGeometrySurfaceLayer.test.ts#lays down exactly its volume, no steeper than its repose`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No mass calculation is required. Nearest-face preparation is deferred to a localized source and corner indexing to the first neighbourhood. An empty layer skips press projection. With no patches, deposits or presses the result needs no welding, refinement or area calculation.
- Shape construction: [weldSurface](../../src/internal/surface-marks/weldSurface.ts) joins coincident corners. [divideNear](../../src/internal/surface-marks/divideNear.ts) splits shared edges near active spans, reports an exhausted budget and keeps only triangles with a depth history downstream.
- Spatial queries: [prepareCorners](../../src/internal/surface-marks/prepareCorners.ts) limits point visits. A collapsed grid scale falls back to a scan. Nearest ties favour the lower corner ordinal. Cap neighbourhoods use binary cells or direct distances for unsafe ordinals.
- Coupling: Deposits precede solids and withdrawals on each active row. Area-weighted cap depths give the declared volume before subsequent removals.
- Numerical decisions: The steepest cap slope is twice peak depth over radius. The largest local landing sum determines the required radius. Extreme scales and pruning still need independent comparisons.
- Approximation: Finite refinement and the estimated distribution of overlapping deposits leave a slope and displacement error gap, particularly at the face budget.

With r active rows in n clock entries, allocate r event buckets and sort their keys instead of allocating two n-row grids. With 27 neighbour lookups per cap, at most 27 landings use direct distances. Dense costs and equal-accuracy volume, face and visit totals remain unmeasured.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One welded surface, at most one nearest-face query and one corner grid serve the request. [prepareSurfaceClock](../../src/internal/surface-marks/prepareSurfaceClock.ts) retains only needed seconds. Mesh changes need a fresh preparation. No independent unaffected-work or undo counts are available.

- satisfied: false

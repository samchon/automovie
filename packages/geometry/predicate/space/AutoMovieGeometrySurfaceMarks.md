# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySurfaceMarks.IPrepared.read](../../src/space/AutoMovieGeometrySurfaceMarks.ts) samples the moved-corner depths in [prepareSurfaceMarks](../../src/internal/surface-marks/prepareSurfaceMarks.ts). A transient dent and a retained track share the same sparse reader.

The [public control](../../src/space/AutoMovieGeometrySurfaceMarks.test.ts#L88) is `src/space/AutoMovieGeometrySurfaceMarks.test.ts#reuses prepared marks with zero source rereads, clamps to [0, greatest], and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No solids, geometry, mass or contact calculation is revisited. A nonretaining surface needs no prefix maxima.
- Shape construction: Each moved corner produces one Float32 depth in the prepared ordinal order. Unmoved corners require no output.
- Spatial queries: [prepareSurfaceClock](../../src/internal/surface-marks/prepareSurfaceClock.ts) performs a single upper bound for the whole probe before the per-corner row searches.
- Coupling: Adjacent depths interpolate with zero at an unpressed row. The greater of instantaneous depth and retained peak gives the dent.
- Numerical decisions: Equality includes the current row. Before the first press interval the output is zero. The final row holds beyond the clock.
- Approximation: This is interpolation of sampled dent depths, with Float32 rounding. No continuous penetration claim follows.

A clock with k affected rows keeps at most 3k keys. A probe needs one clock lookup and one logarithmic lookup per moved track, with no replay of earlier presses. The dense-history comparison and output rounding measurements remain pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Clock and track arrays survive all probes of the prepared result. A new press sequence affects which peaks survive. Mesh rereads and edit and undo parity have not been observed for this revision.

- satisfied: false

# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySurfaceMarks.prepare](../../src/space/AutoMovieGeometrySurfaceMarks.ts) records the dents left by the declared solid poses in [prepareSurfaceMarks](../../src/internal/surface-marks/prepareSurfaceMarks.ts). A moving wheel and a stationary stamp use the same projection.

The [public control](../../src/space/AutoMovieGeometrySurfaceMarks.test.ts#L60) is `src/space/AutoMovieGeometrySurfaceMarks.test.ts#a foot leaves the kept share of its depth, and a floor without one comes back`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Absent or distant presses return the original index order with no refinement or tracks. [listNearSolids](../../src/internal/surface-marks/listNearSolids.ts) still reports unusable solids.
- Shape construction: [divideNear](../../src/internal/surface-marks/divideNear.ts) bisects shared edges consistently and records both parents. Interpolated normals use the first parent when their sum vanishes.
- Spatial queries: One [prepareCorners](../../src/internal/surface-marks/prepareCorners.ts) grid serves all candidate boxes. [depthAlong](../../src/internal/surface-marks/depthAlong.ts) queries the transformed ray only for surviving corners.
- Coupling: Maximum penetration at a row combines simultaneous presses. Peak retention belongs to each corner independently. No inter-body solve is needed.
- Numerical decisions: Rows are unsigned ordinals and repeated corner-row hits take the maximum. Ascending moved ordinals preserve the link to the divided mesh.
- Approximation: The refinement ceiling yields a coarser result with findings. Its worst displacement error and near-tangency behaviour remain unbounded here.

For H nonzero corner-row hits and R distinct affected rows, store at most H depth entries and 3R clock keys. With keeps equal to zero there are no H prefix entries. The sparse and dense controls still need counts and ordered finding comparisons.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Refinement and indexing occur once when nearby solids exist. The result retains parents and tracks instead of per-frame geometry. A changed solid or pose requires fresh coverage. Independent edit and undo traces remain pending.

- satisfied: false

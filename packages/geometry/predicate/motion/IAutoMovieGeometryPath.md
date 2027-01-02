# src/motion/IAutoMovieGeometryPath.ts#IAutoMovieGeometryPath.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IAutoMovieGeometryPath.at` declares the arc-distance lookup that a prepared spatial path exposes; its implementation is returned by `src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.prepare` through `src/internal/spatial-path/prepareSpatialPath.ts#prepareSpatialPath`. It maps any distance to a clamped rigid frame with local +Z along the tangent and +Y carrying the bank, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the frame at the requested arc distance is produced.
- Shape construction: The frame and arc table are built once by the preparing operation; `at` only evaluates them.
- Spatial queries: Lookup clamps distances to both ends of the measured course and interpolates the frame within the table.
- Coupling: Distance is the sum of measured chord lengths in the same table that drives frame evaluation, so length and position agree.
- Numerical decisions: Binary64 distances are compared against accumulated chord lengths with endpoint clamping.
- Approximation: Frames follow the prepared table's interpolation; callers receive the table-defined approximation rather than a fresh exact curve solve.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The frame reader reuses the caller-retained prepared table across repeated probes without rebuilding; the interface itself holds no state or global cache.

- satisfied: true

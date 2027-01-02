# src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.arcParameters

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`arcParameters` forwards a cubic Hermite span and optional deviation to `src/internal/spatial-path/arcParameters.ts#arcParameters`, returning the chord parameters within the deviation bound or null when an array cannot hold them. It handles any finite span that admits parameters and computes no mass property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the chord parameter list with both endpoints is produced.
- Shape construction: Parameters are derived from the quadratic and cubic coefficients so each chord's maximum deviation satisfies `h² * max |p''| <= 8 * deviation`.
- Spatial queries: No spatial query is performed.
- Coupling: Step sizing couples curvature and deviation; symmetric inward marching keeps reflection-symmetric loops holonomy-free.
- Numerical decisions: Scale is first normalized to avoid overflow, and scale-safe vector norms evaluate curvature without underflow; array capacity is checked before returning.
- Approximation: Chords are guaranteed within the requested deviation by the affine second-derivative bound; uniform fallback is used when curvature variation does not justify adaptive steps.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function computes only its return list with no retained cache; equal span and deviation reproduce identical parameters.

- satisfied: true

# src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards its arguments to `src/internal/spatial-path/prepareSpatialPath.ts#prepareSpatialPath`, which builds the distance and frame table of an authored spatial path or returns null for a degenerate course. It serves every admitted course shape for rail and camera travel and performs no mass, volume or inertia calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the arc-length lookup and clamped frame reader for the course are prepared.
- Shape construction: `spatialPathTable` discretizes the course and measures chord lengths to build arc distances; `prepare` wraps that table into a reader.
- Spatial queries: Frame lookup locates the requested distance on the table and clamps to both ends.
- Coupling: Table length and `at` lookup share the same chord arc-length accumulation so distance and frame agree.
- Numerical decisions: Distances accumulate as binary64 chord lengths; a table with no measurable length yields null rather than a fabricated frame.
- Approximation: The returned path interpolates frames along the measured chord table; spatial detail is limited by the table's discretization law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares its own table and returns a closure retaining it; no module-level cache is used, and repeated probes read the prepared table without rebuilding.

- satisfied: true

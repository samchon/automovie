# src/math/calculus/AutoMovieGeometryMonotoneInverse.ts#AutoMovieGeometryMonotoneInverse.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards sample pairs to `src/internal/interpolation/prepareMonotoneInverse.ts#prepareMonotoneInverse`, returning a result containing a reader of inputs for outputs in the closed sampled range or findings for invalid columns/counts. It owns shared monotone-branch inversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a reusable inverse reader; samples are snapshotted and strictly monotone columns validated once.
- Shape construction: Inapplicable; scalar piecewise-linear inverse construction, no geometric shape.
- Spatial queries: Inapplicable; one-dimensional range lookup on the sampled branch.
- Coupling: Input/output columns are coupled through the straight-segment inverse; knots return stored inputs, extrapolation refuses, and reversing laws require caller branching.
- Numerical decisions: Binary64 inverse of each straight segment rounded once; findings report count first then each row input before output as documented.
- Approximation: Piecewise-linear inverse rounded once between knots; on an output interval of width h the error is the segment rounding plus `M h^2/8` as explicitly documented; no hidden higher-order fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader owns the copied sample pair snapshot and reuses it across queries without rebuilding; no global or input-attached cache exists.
- satisfied: true

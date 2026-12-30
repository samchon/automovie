# src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.prepare

[Public definition](../../src/motion/AutoMovieGeometrySpatialPath.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified. [prepareSpatialPath](../../src/internal/spatial-path/prepareSpatialPath.ts) retains the table for repeated frame queries. Compare reversed open spans and both sides of a closed seam after the curvature change.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing arc-distance and banked-frame lookup tables (`IAutoMovieGeometryPath | null`) for spatial rail and camera courses in [prepareSpatialPath.ts](../../src/internal/spatial-path/prepareSpatialPath.ts) without motion compilation, timing, or caller-specific rules. Earlier checks passed on straight/smooth, open/closed, reversal, repeated-point tilt step, vertical-guide, and reflection-symmetric 3D banked loop courses plus degenerate `null` refusals in [AutoMovieGeometrySpatialPath.test.ts](../../src/motion/AutoMovieGeometrySpatialPath.test.ts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSpatialPath.ts`; precomputes cumulative chord-length tables and rotation-minimizing transport frames once at preparation so repeated `at(distance)` reads locate spans logarithmically and interpolate without re-integrating spans.
- Shape construction: Reviewed and applied; uses adaptive `arcParameters` subdivision (1 chord on straight spans, strictly fewer chords than uniform on curved spans), handles degenerate duplicate points without phantom length, and returns `null` on zero-length or invalid-tilt inputs (`AutoMovieGeometrySpatialPath.test.ts`).
- Spatial queries: Reviewed and applied; `at(distance)` locates the arc-length span over the monotone cumulative-length table and clamps outside `[0, length]`.
- Coupling: Reviewed and applied; separates static spatial course geometry from time-parameterized speed schedules in Kinematics.
- Numerical decisions: Reviewed and applied; preserves zero holonomy twist (`<= 1e-12`) on reflection-symmetric closed 3D loops, exact seam closure `at(0) === at(length)`, and upright orientation through 180-degree reversals (`AutoMovieGeometrySpatialPath.test.ts`).
- Approximation: Reviewed and applied; independent 400-sample polyline integration agrees with `path.length` within `0.5%` and chord error stays within caller deviation (`AutoMovieGeometrySpatialPath.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; builds arc-length and transport-frame tables once per course and reuses them identically regardless of read order (`AutoMovieGeometrySpatialPath.test.ts:69-88`). Builds no spatial 3D collision, loft, winding, or skin index, and firsthand source audit of `prepareSpatialPath.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: false

# src/motion/AutoMovieGeometrySpatialPath.ts#AutoMovieGeometrySpatialPath.arcParameters

[Public definition](../../src/motion/AutoMovieGeometrySpatialPath.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified. [arcParameters](../../src/internal/spatial-path/arcParameters.ts) rescales both cubic coefficients and deviation by 1/16 before large derivative products. The remaining step uses the unrelaxed chord bound. The left array becomes the result, saving one prefix copy. Compare stops under exact power-of-two rescaling near the binary64 ceiling and check each chord against an independent cubic evaluation.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns generating adaptive unit-interval `[0, 1]` chord-parameter stops for a cubic Hermite span in [arcParameters.ts](../../src/internal/spatial-path/arcParameters.ts) without caller-specific rules. Earlier checks passed on straight, quadratic, varying-curvature cubic, reversed, `1e-200`, `1e200`, and `0.5%`-extent policy spans in [AutoMovieGeometrySpatialPath.test.ts](../../src/motion/AutoMovieGeometrySpatialPath.test.ts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `arcParameters.ts`; returns `[0, 1]` immediately on straight spans and marches adaptively on varying-curvature cubics using strictly fewer chords than uniform bounds (`<= 90` vs `123` and `<= 68` vs `87`, and `> 4x` fewer at `0.5%` extent in `AutoMovieGeometrySpatialPath.test.ts:106-184`).
- Shape construction: Reviewed and applied; bounds quarter, midpoint, and three-quarter interior chord deviations to `<= deviation` across all intervals (`AutoMovieGeometrySpatialPath.test.ts`).
- Spatial queries: Reviewed and inapplicable; 1D parameter subdivision.
- Coupling: Reviewed and applied; separates single-span parameter selection from multi-span table assembly.
- Numerical decisions: Reviewed and applied; preserves time-reversal symmetry `|revKnots[i] - (1 - knots[n - i])| <= 1e-15` and scale safety across `1e-200` and `1e200` curvatures without underflowing or overflowing into 1 chord (`AutoMovieGeometrySpatialPath.test.ts:127-159`).
- Approximation: Reviewed and applied; meets `1 mm` and `0.5%` local-extent chord error bounds inclusively (`AutoMovieGeometrySpatialPath.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; returns fresh parameter stops consumed once during `prepareSpatialPath` (`AutoMovieGeometrySpatialPath.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `arcParameters.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: false

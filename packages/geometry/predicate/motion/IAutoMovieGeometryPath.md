# src/motion/IAutoMovieGeometryPath.ts#IAutoMovieGeometryPath.at

[Public definition](../../src/motion/IAutoMovieGeometryPath.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IAutoMovieGeometryPath.at` is the prepared spatial-course reader contract returned by `AutoMovieGeometrySpatialPath.prepare` ([prepareSpatialPath.ts](../../src/internal/spatial-path/prepareSpatialPath.ts)), sampling world position and banked rigid-frame rotation at any arc distance in metres without motion timing or caller-specific rules. Earlier checks passed across straight, smooth, closed, reversal, and 3D banked loop courses in [AutoMovieGeometrySpatialPath.test.ts](../../src/motion/AutoMovieGeometrySpatialPath.test.ts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied via `prepareSpatialPath.ts`; interpolates position and rotation directly from the prepared chord-distance and frame tables without rebuilding spans.
- Shape construction: Reviewed and inapplicable; point-and-frame query over prepared course.
- Spatial queries: Reviewed and applied; locates the enclosing distance span logarithmically over the monotone cumulative-length table and clamps outside `[0, length]` (`AutoMovieGeometrySpatialPath.test.ts`).
- Coupling: Reviewed and applied; separates static course lookup from Kinematics timing schedules.
- Numerical decisions: Reviewed and applied; maintains unit quaternion frames (`|q|^2 = 1 +- 1e-6`), orthogonality, exact closed-seam parity `at(0) === at(length)`, and read-order independence (`AutoMovieGeometrySpatialPath.test.ts`).
- Approximation: Reviewed and applied; piecewise-chord interpolation meets the `1 mm` / `0.5%` deviation bounds previously verified in `AutoMovieGeometrySpatialPath.test.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per-query reader reusing the course tables built once by `AutoMovieGeometrySpatialPath.prepare` with read-order independence (`AutoMovieGeometrySpatialPath.test.ts:69-88`). Builds no spatial 3D collision, loft, winding, or skin index, and firsthand source audit of `prepareSpatialPath.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: false

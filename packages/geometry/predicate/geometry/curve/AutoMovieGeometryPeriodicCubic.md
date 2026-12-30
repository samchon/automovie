# src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts#AutoMovieGeometryPeriodicCubic.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Uniform samples around a turn determine the cyclic cubic with continuous first and second derivatives. The caller may query only angles or also request the full range.

Source and cases include [AutoMovieGeometryPeriodicCubic.create](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts), [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) and [AutoMovieGeometryPeriodicCubic.test.ts, line 7](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L7).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#one cyclic solve serves all phases and one frozen enclosure across edits`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Two directional recurrences solve the cyclic 1,4,1 system in linear passes. Compare storage and work with dense elimination. A value-only workload requests zero span enclosures. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The prepared object contains angle and range readers without constructing a spatial curve.
- Spatial queries: Wrap the angle and select the uniform cell directly. Enclosure must visit every cell at least once.
- Coupling: The cyclic curvature equations couple both ends. Forward and reverse recurrences satisfy the periodic seam together.
- Numerical decisions: Compare against independent cyclic elimination and analytic stationary points. Check negative wrap and the closing seam. A sampled maximum cannot replace a bound on every evaluated span.
- Approximation: The range must enclose the evaluated polynomial, including roundoff. Compare stationary points with outward span bounds and retain any unresolved refusal.

The work comparison for `create` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure captures copied samples, curvatures and slopes. Compute the frozen enclosure on the first range request only. Compare subsequent calls, a changed sample and undo with fresh solutions. Current evidence does not establish the full reuse and invalidation comparison for `create`.

- satisfied: false


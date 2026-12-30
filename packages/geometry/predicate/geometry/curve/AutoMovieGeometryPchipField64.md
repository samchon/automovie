# src/geometry/curve/AutoMovieGeometryPchipField64.ts#AutoMovieGeometryPchipField64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Field probes read every column at the requested derivative order. Boolean arguments select value or first derivative. Order two selects curvature of the component polynomial. The outer spans also support extrapolation.

Source and cases include [AutoMovieGeometryPchipField64.prototype.at](../../../src/geometry/curve/AutoMovieGeometryPchipField64.ts), [preparePchipField](../../../src/internal/curve-interpolation/preparePchipField.ts), [readPchipFieldAt](../../../src/internal/curve-interpolation/readPchipFieldAt.ts) and [AutoMovieGeometryPchipField64.test.ts, line 7](../../../src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#L7) and [field extrapolation](../../../src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#L41).

The earlier record reports 167 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#owns one support snapshot and selects only one coefficient row per query`

`src/geometry/curve/AutoMovieGeometryPchipField64.test.ts#derivatives avoid overflowing terms when the cubic result is representable`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One lookup and offset serve all C columns instead of C independent searches. Supplied derivatives avoid slope resolution during preparation while the secants still participate in the coefficients. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Return exactly one order across the columns. No path or mesh is built.
- Spatial queries: locateSpan makes a single interval choice for every component at this coordinate.
- Coupling: All components share the local offset. Their coefficients and exceptional evaluation branches remain independent.
- Numerical decisions: Compare each order with symbolic cubic powers, including extrapolation and cancellation that triggers the exact evaluation fallback. Test the boolean aliases against orders zero and one.
- Approximation: Check the power evaluation and exact fallback against the original cubic on both end extensions. Extrapolation gives no source-data guarantee.

The work comparison for `at` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The constructor copies the source field and prepares span coefficients once. Probe several orders after changing the caller’s arrays. Compare the old snapshot with a fresh field after undo. Current evidence does not establish the full reuse and invalidation comparison for `at`.

- satisfied: false

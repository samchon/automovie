# src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts#AutoMovieGeometryLocalHermiteField64.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The prepared field supplies interval cells and station jets for paths at increasing longitudinal coordinates. Ruled interpolation needs only the adjacent pair. Quadratic derivatives also depend on their neighbours.

Source and cases include [AutoMovieGeometryLocalHermiteField64.prepare](../../../src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts), [prepareLocalHermiteField](../../../src/internal/local-hermite-field/prepareLocalHermiteField.ts) and [AutoMovieGeometryCurveWave28.test.ts, line 157](../../../src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#L157).

The earlier record reports two public and nine field cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies monotonic span grouping, ruled stencil skip, translation invariance, and edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Copy the input spans once. For a ruled interval inspect two paths and build no quadratic stencils, against up to four relevant paths for the quadratic law. Compare with partitioning every station on every probe. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: Restrict each supporting path to a common knot interval. Four Bernstein rows represent the resulting longitudinal cubic.
- Spatial queries: Interval construction advances monotonically through the common partition. Individual station queries locate their own span.
- Coupling: Quadratic interpolation uses two- or three-station stencils. Ruled interpolation omits the stencil solve entirely.
- Numerical decisions: Compare a linear ruled patch and a quadratic trajectory with exact position and derivative formulas. Include repeated station coordinates and unequal path knots at an interval boundary.
- Approximation: Check the two endpoint laws and derivative continuity only where the chosen law requires it. Compare the tensor patch with direct evaluation of the station field.

The work comparison for `prepare` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The field retains owned paths and partitions. Rebuilding mutable cell rows on demand avoids sharing caller mutations. Count the first and repeated restrictions and compare an input edit and undo with a newly prepared field. Current evidence does not establish the full reuse and invalidation comparison for `prepare`.

- satisfied: false


# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.stations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A sequence must rise by the requested positive minimum at each adjacent pair. A refusal names the producer and the first invalid layer.

Source and cases include [AutoMovieGeometryLoftContract.stations](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts), [engineLoftContract](../../../src/internal/loft/engineLoftContract.ts), [stations](../../../src/internal/loft/engineLoftContract/loft/engineLoftContract/stations.ts) and [AutoMovieGeometryLoftContract.test.ts, line 7](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#L7).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#stations and splineGap admit strictly increasing spans across scales and refuse degenerate station lists`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read n entries once by carrying the previous coordinate, against 2(n−1) reads by independently fetching both endpoints. A list shorter than two needs no coordinate read. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The guard returns the original station sequence, with no loft geometry.
- Spatial queries: One forward scan preserves the first invalid neighbour. A sorted replacement could hide a bad order.
- Coupling: Only adjacent differences and the caller’s minimum determine admission.
- Numerical decisions: Compare a step equal to the threshold and its immediate neighbours. A positive difference that overflows still fails. Check the first offending layer before later defects.
- Approximation: Compare the represented step at the threshold. No fitted station positions are substituted.

The work comparison for `stations` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Success returns the same array. An edit invalidates its previous admission. Change one interior point and verify both neighbouring steps and the restored first-error order. Current evidence does not establish the full reuse and invalidation comparison for `stations`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A producer supplies scalar jet entries and an inclusive magnitude bound. The first out-of-range entry determines the reported index.

Source and cases include [AutoMovieGeometryLoftContract.jet](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts), [engineLoftContract](../../../src/internal/loft/engineLoftContract.ts), [jet](../../../src/internal/loft/engineLoftContract/loft/engineLoftContract/jet.ts) and [AutoMovieGeometryLoftContract.test.ts, line 27](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#L27).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#jet admits values within its bound and refuses one outside it`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n valid entries compare n absolute values. An invalid entry at i should stop after i+1 comparisons. A map followed by a separate search would allocate n magnitudes. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Admission carries the original derivative values without interpolation.
- Spatial queries: Entry order identifies the first failure. No spatial bounds apply.
- Coupling: A violation of any component rejects the entire record. No compensating change in another entry is allowed.
- Numerical decisions: Check positive and negative equality, a value immediately above the bound and a nonfinite entry under a finite bound. Verify the producer name and failing index.
- Approximation: The absolute bound applies to the supplied samples only. Interior extrema require a separate check.

The work comparison for `jet` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned brand borrows the array. Recheck after changing either a coefficient or the bound. Compare restored admission with the original identity and failure order. Current evidence does not establish the full reuse and invalidation comparison for `jet`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.ring

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The ring contract asks for nonzero signed area projected onto XZ. A vertical polygon with a nonzero three-dimensional area can still fail this test.

Source and cases include [AutoMovieGeometryLoftContract.ring](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts), [engineLoftContract](../../../src/internal/loft/engineLoftContract.ts), [ring](../../../src/internal/loft/engineLoftContract/loft/engineLoftContract/ring.ts) and [AutoMovieGeometryLoftContract.test.ts, line 54](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#L54).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#retains a translated concave ring in either winding even when rounded area vanishes`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Generate 2n signed shoelace products for n vertices and ask for one sign. A ring shorter than three skips the determinant. No fan or centroid construction is needed. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The original loop is retained with no generated cap or triangles.
- Spatial queries: Loop order supplies the next endpoint, including the closing edge.
- Coupling: Two products per edge feed one signed sum. Separate absolute edge areas would defeat cancellation.
- Numerical decisions: Compare binary64SumProductsSign with independent integer-grid shoelace sums after a large translation. Include cancellation, reversal and a self-crossing polygon whose signed area vanishes.
- Approximation: A signed projected-area decision is independent of tessellation quality and does not establish ring simplicity.

The work comparison for `ring` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The admitted array retains its original order. An X or Z edit changes adjacent terms. A Y-only change leaves the projected area unchanged. Check both edits and undo. Current evidence does not establish the full reuse and invalidation comparison for `ring`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.splineGap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The minimum spline spacing is one millionth of the absolute endpoint span. Interior station ordering is checked separately by stations.

Source and cases include [AutoMovieGeometryLoftContract.splineGap](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts), [engineLoftContract](../../../src/internal/loft/engineLoftContract.ts), [splineGap](../../../src/internal/loft/engineLoftContract/loft/engineLoftContract/splineGap.ts) and [AutoMovieGeometryLoftContract.test.ts, line 7](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#L7).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#stations and splineGap admit strictly increasing spans across scales and refuse degenerate station lists`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read two endpoints instead of scanning n values. If subtraction overflows, scale the endpoints before subtracting so a representable minimum gap remains available. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Return a physical step size without modifying the knots.
- Spatial queries: Only endpoint access is needed. Sorting or finding extrema would change the stated rule.
- Coupling: The share is constant across a given station chain. Subsequent admission checks each actual gap.
- Numerical decisions: Compare symmetric maximum coordinates with the scaled exact span. Include reversed endpoints and a tiny span whose fractional gap underflows. This proportional rule alone cannot prove conditioning of a particular solve.
- Approximation: Compare the relative rule at several scales. Underflow of the derived minimum must not silently admit a repeated knot.

The work comparison for `splineGap` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the first and last coordinates enter the gap. Moving an interior knot should leave it unchanged. Restore an endpoint and compare with a fresh gap calculation. Current evidence does not establish the full reuse and invalidation comparison for `splineGap`.

- satisfied: false

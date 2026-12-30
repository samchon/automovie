# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutlineRead.at](../../../src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts) uses [at.ts](../../../src/internal/curve/engineViewOutlineRead/at.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts).

`at` delegates to `src/internal/curve/engineViewOutlineRead` to evaluate an admitted outline's scalar value, parameter-space derivatives, and explicitly available physical station derivatives at `station` (`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts`). It serves loft and frame consumers needing full jets without model-specific rules. The earlier engine suite passed with `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts`.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#verifies OutlineRead.{value,at} and ParallelAxis.{create,from} across scales and refusals` and `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity`. `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#natural and Hermite reads reuse the same %i prepared knots` uses sixteen and thirty-two knots.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A qualified reading needs no shape or mass. `at.ts` reads a polynomial value and both parameter derivatives together away from a pole. At a pole it reads the parameter derivatives separately.
- Shape construction: The jet records a scalar graph sample. No polygonal approximation enters.
- Spatial queries: The station read counter covers the natural spline case.
- Coupling: `applyOutlineStation` converts the derivatives when the parameter change is available.
- Numerical decisions: The bottom pole has zero value, a null station jet and status `singular-pole`. A failed conversion away from the pole can report overflow.
- Approximation: The straight example compares the value and first station derivative with analytic values.

[applyOutlineStation](../../../src/internal/curve/engineViewOutlineRead/applyOutlineStation.ts) applies the slope to curvature twice. A large slope can have an overflowing square even when the composed product fits. Opposite overflowing terms can cancel. [composeCurvature](../../../src/internal/curve/engineViewParameter/composeCurvature.ts) lifts both products to a common integer grid on overflow, tiny results or substantial cancellation, then rounds their sum once. Only a derivative request reaches this operation. The scalar path performs zero exact compositions versus at most one for a station jet.

`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts` bounds indexed station reads by `ceil(log2(N)) + 8` for 32 and 64 knots. It checks the regular reading, the pole, refusal and restoration after an edit. Geometry must verify the newer public control and changed outline construction in a full run.

[readOutlineStation](../../../src/internal/curve/engineViewOutlineRead/readOutlineStation.ts) carries both evaluated quotients to the polynomial conversion. Compare with independent differentiation at a regular station, a singular map endpoint, a closing pole and a station whose second derivative overflows. A finite value alone cannot distinguish the last three.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`at.ts` reads the existing spline or Hermite curve. `AutoMovieGeometryViewOutlineRead.test.ts` compares the restored jet with the original and counts station reads on a natural spline. Geometry must measure preparation counts for both representations and run the newer controls in the full suite.

Changing the requested station can invalidate a span choice, never the prepared coefficients. Count zero curve builds across the first, repeated and restored station.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.value

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryViewOutlineRead.value](../../../src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts) uses [value.ts](../../../src/internal/curve/engineViewOutlineRead/value.ts) with [public cases](../../../src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts).

`value` delegates to `src/internal/curve/engineViewOutlineRead` to evaluate only the scalar value of an admitted outline at `station` without computing derivatives or allocating a full `IReading` record (`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts`). It serves value-only consumers without model-specific rules. The earlier engine suite passed with `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts`.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#verifies OutlineRead.{value,at} and ParallelAxis.{create,from} across scales and refusals` and `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity`. `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#natural and Hermite reads reuse the same %i prepared knots` uses sixteen and thirty-two knots.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A scalar request builds no shape and computes no mass. `value.ts` uses [mapStation](../../../src/internal/curve/engineViewParameter/mapStation.ts) once for admission and conversion and calls `valueAt.ts` without requesting a station jet.
- Shape construction: The result encloses one scalar. No frame, derivative row or sampled surface is constructed.
- Spatial queries: The public spline cases bound reads at 32 and 64 knots.
- Coupling: `valueAt.ts` selects the natural or Hermite polynomial unless the station is a pole.
- Numerical decisions: An out-of-domain parameter refuses the measurement. A pole returns zero.
- Approximation: The two readers use the same prepared outline.

`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts` checks agreement with `at`, zero at a pole and a changed and restored knot. It counts indexed station reads, not derivative evaluations. Geometry must compare derivative calls with a positive `at` control on the same regular input and verify both branches in a full run.

Compare the scalar and ordered refusal with the qualified reader on identical natural and Hermite input. Count zero calls to parameterJetTerms versus one in a qualified interior read.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`valueAt.ts` reuses the supplied curve. `AutoMovieGeometryViewOutlineRead.test.ts` checks a changed knot and restores the original value. Geometry must verify no rebuilds for repeated scalar reads of both natural and Hermite spans in a full run.

A change to a query station alone leaves coefficients intact. Compare restored results across an ordinary knot, an extension and an endpoint.

- satisfied: false


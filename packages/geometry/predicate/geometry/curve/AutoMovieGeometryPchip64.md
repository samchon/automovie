# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A scalar query selects either the value or first derivative of the prepared powers. Coordinates outside the closed scalar domain are rejected.

Source and cases include [AutoMovieGeometryPchip64.prototype.at](../../../src/geometry/curve/AutoMovieGeometryPchip64.ts), [preparePchipSplinePowers](../../../src/internal/curve-interpolation/preparePchipSplinePowers.ts), [readPchipSplineAt](../../../src/internal/curve-interpolation/readPchipSplineAt.ts) and [AutoMovieGeometryPchip64.test.ts, line 16](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L16).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#recovers finite endpoint values across an overflowing Horner product`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One interval lookup selects one coefficient row. Evaluating both orders for a scalar request would execute a second polynomial. Out-of-range requests need no coefficient reads. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Only one scalar power series is evaluated per request.
- Spatial queries: Check the outer limits before locating the span by bisection.
- Coupling: The requested order determines which powers contribute. Both orders use the same prepared coefficients.
- Numerical decisions: Compare monotone and flat spans with cubic Hermite basis evaluation at the two endpoints and inside. Check the adjacent exterior values for refusal.
- Approximation: Compare the rounded power expansion with the corresponding Hermite polynomial at the same station.

The work comparison for `at` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared powers belong to the input knots. Compare first and repeated probes after replacing one row and after undo. Neither path recomputes station derivatives. Current evidence does not establish the full reuse and invalidation comparison for `at`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.slopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Given increasing coordinates and scalar samples, derive the shape-preserving slope at each station. A secant reversal forces a flat local extremum.

Source and cases include [AutoMovieGeometryPchip64.slopes](../../../src/geometry/curve/AutoMovieGeometryPchip64.ts), [resolvePchipStationSlopes](../../../src/internal/curve-interpolation/resolvePchipStationSlopes.ts), [readPchipSecants](../../../src/internal/curve-interpolation/readPchipSecants.ts) and [AutoMovieGeometryPchip64.test.ts, line 7](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L7).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#retains finite slopes when widths are subnormal or endpoint differences overflow`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The secant reader now carries the previous sample, requiring n reads against 2(n−1) for independent differences. Compute the n−1 widths once before slope resolution. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Station slopes are computed without building a sampled interpolant.
- Spatial queries: The input ordering defines the local stencil without a search.
- Coupling: readPchipWidths and readPchipSecants feed the same slope resolver as the direct secant API.
- Numerical decisions: Check a nonuniform affine line, a flat step and a direction change. Compare the limited end slopes with the independent one-sided formula and reject nonpositive spacing.
- Approximation: Check the shape of the induced cubic on monotone spans. No assertion about unavailable source derivatives follows.

The work comparison for `slopes` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The width and secant arrays serve only this sample set. Compare changed and restored endpoint values with direct resolution from fresh secants. Current evidence does not establish the full reuse and invalidation comparison for `slopes`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fromSecants

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Callers with interval widths and secants can skip sample differencing. One interval gives the same slope at both ends.

Source and cases include [AutoMovieGeometryPchip64.fromSecants](../../../src/geometry/curve/AutoMovieGeometryPchip64.ts), [resolvePchipSlopes](../../../src/internal/curve-interpolation/resolvePchipSlopes.ts) and [AutoMovieGeometryPchip64.test.ts, line 49](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L49).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#Scale extreme PCHIP widths and avoid overwriting a zero filled slope array`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Carry the previous width and secant through the n intervals. A same-value or opposite-sign pair bypasses the harmonic quotient. Count those cases separately from ordinary nonzero pairs. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Return nodal rates directly from the supplied interval quantities.
- Spatial queries: Widths and secants pair by ordinal, without a spatial query.
- Coupling: Adjacent secants determine the interior rate. The first and last pairs supply one-sided endpoint limits.
- Numerical decisions: Check the weighted harmonic mean against rational arithmetic when the widths are subnormal or close to overflow. Include zero secants and endpoint limiting separately.
- Approximation: Compare the weighted harmonic rule with a rational reference where direct reciprocals lose range.

The work comparison for `fromSecants` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolver can write into the supplied result storage. Overwrite all n+1 entries, then change a sign and undo it. Compare both writes with newly allocated output. Current evidence does not establish the full reuse and invalidation comparison for `fromSecants`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A rectangular table of triples requires independent station derivatives for every coordinate on a common longitudinal chart.

Source and cases include [AutoMovieGeometryPchip64.fieldSlopes](../../../src/geometry/curve/AutoMovieGeometryPchip64.ts), [resolvePchipFieldSlopes](../../../src/internal/curve-interpolation/resolvePchipFieldSlopes.ts) and [AutoMovieGeometryPchip64.test.ts, line 25](../../../src/geometry/curve/AutoMovieGeometryPchip64.test.ts#L25).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPchip64.test.ts#shares field work across components and visits each input coordinate once`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n stations and m columns share n−1 widths across 3m series. The square public case expects 3n² component reads. Independent width preparation repeats 3m times. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The table of triples is independent of any later loft triangulation.
- Spatial queries: Column position and station index identify each stencil.
- Coupling: All coordinate series share widths. Each sign decision is local to a coordinate.
- Numerical decisions: Compare each column with scalar harmonic means on uneven stations. A plateau in one coordinate must leave an unrelated monotone coordinate unchanged.
- Approximation: Check each component’s cubic against its scalar law. Component monotonicity alone does not imply a geometric distance bound.

The work comparison for `fieldSlopes` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Width preparation is local to a field. Reuse the component work rows only after copying their output. Compare an edit to one column and its restoration with fresh scalar calculations. Current evidence does not establish the full reuse and invalidation comparison for `fieldSlopes`.

- satisfied: false

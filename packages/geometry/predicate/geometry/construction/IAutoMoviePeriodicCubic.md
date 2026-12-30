# src/geometry/construction/IAutoMoviePeriodicCubic.ts#IAutoMoviePeriodicCubic.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The prepared scalar reader wraps the requested angle and evaluates the containing cubic. A constant ring and a sampled cosine use the same uniform chart.

Source and cases include [IAutoMoviePeriodicCubic.IPrepared.at](../../../src/geometry/construction/IAutoMoviePeriodicCubic.ts), [AutoMovieGeometryPeriodicCubic](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts), [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) and [AutoMovieGeometryPeriodicCubic.test.ts, line 74](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L74).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#matches independent cyclic tridiagonal solve, extreme phases, and non-finite range refusal`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A probe selects one cell by division and floor and reads two adjacent curvatures. A search through all m knots would inspect m entries in the last cell. Neither path needs faces or mass. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: One ordinate comes from the prepared nodal values and derivatives. No mesh is requested.
- Spatial queries: Select the uniform cell by floor and clamp the last index after modular reduction.
- Coupling: The two adjacent curvatures are coupled during preparation. Evaluation uses a local Horner polynomial.
- Numerical decisions: Compare ordinary, negative and many-turn phases with a dense cyclic system solved independently by elimination. Sampling cannot certify every phase.
- Approximation: The reader defines the interpolant. Error against an underlying continuous function requires a separate sampling law.

The work comparison for `at` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure owns the copied samples, curvatures, slopes and divisor. Count one solve for m samples, zero further source reads for q angles and no enclosure calls until range is requested. Current evidence does not establish the full reuse and invalidation comparison for `at`.

- satisfied: false

# src/geometry/construction/IAutoMoviePeriodicCubic.ts#IAutoMoviePeriodicCubic.IPrepared.range

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The range reader encloses the evaluated periodic cubic across the complete turn. Too few controls or unresolved interval arithmetic refuse the enclosure.

Source and cases include [IAutoMoviePeriodicCubic.IPrepared.range](../../../src/geometry/construction/IAutoMoviePeriodicCubic.ts), [AutoMovieGeometryPeriodicCubic](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts), [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) and [AutoMovieGeometryPeriodicCubic.test.ts, line 7](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#L7).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts#one cyclic solve serves all phases and one frozen enclosure across edits`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The first request encloses m cells. Subsequent requests return the same frozen pair. Recomputing bounds q times would visit qm cells, while angle-only consumers need zero visits. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Enclose the reader over the full cycle without forming a sampled outline.
- Spatial queries: Visit every cell. Check both angular endpoints and stationary values against the outward interval.
- Coupling: Each enclosePeriodicCubicSpan uses the same solved curvatures and slopes. The outer minimum and maximum combine the cell results.
- Numerical decisions: Compare the outward cell bounds against each cubic extremum and both sides of the seam. The sampled public values can falsify an enclosure but cannot prove it.
- Approximation: Check the enclosure of the computed reader including rounding. Fall back to refusal if a finite enclosure cannot be established.

The work comparison for `range` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The retained pair depends on every solved span. Editing a sample requires another cyclic solve and enclosure. Check that the old pair survives, including after undo and after a refusal. Current evidence does not establish the full reuse and invalidation comparison for `range`.

- satisfied: false

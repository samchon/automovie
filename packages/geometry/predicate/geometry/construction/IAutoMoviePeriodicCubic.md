# src/geometry/construction/IAutoMoviePeriodicCubic.ts#IAutoMoviePeriodicCubic.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.at` is the value-reader contract implemented by `src/internal/periodic-cubic/createPeriodicCubic.ts#createPeriodicCubic` and exposed by `AutoMovieGeometryPeriodicCubic.create` in `src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts`. The returned `at` wraps the phase with `positiveModulo`, selects the knot cell and evaluates the cubic using the once-solved curvatures/slopes. It shares the periodic cubic formula inside Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the periodic value at one phase; `at` performs one modulo, cell lookup and cubic evaluation, with no derivative or range work.
- Shape construction: Inapplicable to a scalar curve reader; the dense cubic terms come from the once-prepared `values`, `slopes` and `M` arrays.
- Spatial queries: Inapplicable; a direct `O(1)` cell evaluation is used after preparation.
- Coupling: Curvatures and slopes are solved once in `createPeriodicCubic` from the cyclic `1,4,1` system using the two-pass Unser recursion (`runRoundCycle`), coupling value reads to the shared solve rather than recomputing it.
- Numerical decisions: `createPeriodicCubic` checks overflow of the solve/reading terms before preparing; `at` evaluates the cubic in binary64 with `positiveModulo` handling phase wrapping and the documented rounded cell.
- Approximation: The reader evaluates the computed binary64 spline exactly as defined; no interpolation fit is applied beyond the cubic formula, and no fallback is required for value reads.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
`at` reuses the prepared `values`, `M` and `slopes` arrays owned by the prepared snapshot; no rebuild occurs on each value read. The prepared object is immutable with respect to its inputs (controls copied in `createPeriodicCubic`), so no invalidation path or hidden global cache exists.
- satisfied: true

# src/geometry/construction/IAutoMoviePeriodicCubic.ts#IAutoMoviePeriodicCubic.IPrepared.range

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IPrepared.range` is implemented by the `range` closure in `src/internal/periodic-cubic/createPeriodicCubic.ts#createPeriodicCubic`, enclosing each cubic span with `enclosePeriodicCubicSpan.ts`, `periodicCubicCell.ts` and `encloseOutwardInterval`. It produces a finite outward bound for the computed reader and performs no volume, mass or inertia calculation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one outward interval for all finite phases; the loop processes each knot cell of the prepared reader and throws when arithmetic cannot certify the bound.
- Shape construction: Inapplicable; no shape is built, only interval enclosures of cubic cells.
- Spatial queries: Inapplicable; every knot cell is enclosed, with no pruning required for a complete range.
- Coupling: Range conversion couples to the prepared `values`, `slopes` and curvature arrays from `createPeriodicCubic`; each cell uses the same reader polynomial so the enclosure matches the computed reader rather than the exact cyclic system.
- Numerical decisions: Outward interval arithmetic in `enclosePeriodicCubicSpan.ts` and `periodicCubicAllowance.ts` converts polynomial coefficients to Bernstein form outward, adds the seven-operation binary64 error bound and widens by `adjacentFloat64`.
- Approximation: The range is an intentional outward enlargement of the computed reader, not an exact extrema or exact infinite-precision solution; the error derivation and fallback-to-throw behavior are explicit in the internal modules.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
`range` memoizes the frozen enclosure in the closure after the first successful call; subsequent reads reuse it without rebuilding. A failed call leaves the reader unchanged and does not cache a partial result; no global or input-attached hidden cache exists.
- satisfied: true

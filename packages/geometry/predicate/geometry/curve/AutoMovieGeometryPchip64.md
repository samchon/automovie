# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`AutoMovieGeometryPchip64.prototype.at` forwards `(x, derivative)` to `src/internal/curve-interpolation/readPchipSplineAt.ts#readPchipSplineAt`, evaluating the cubic polynomial built by `preparePchipSplinePowers.ts` inside the closed coordinate range and rejecting extrapolation. It owns shared scalar PCHIP evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the value or derivative at `x` is requested; one interval binary search and one cubic evaluation.
- Shape construction: Inapplicable; the polynomial powers were prepared once in the constructor's `preparePchipSplinePowers` call over the frozen coordinate snapshot.
- Spatial queries: Inapplicable; one-dimensional interval lookup within the stored `xs`.
- Coupling: Interval selection uses the right interval at interior knots and couples to the prepared powers; derivative flag selects the derivative polynomial without rebuilding.
- Numerical decisions: Binary64 polynomial evaluation in `readPchipSplineAt.ts`; outside-range coordinates throw instead of extrapolating.
- Approximation: Exact evaluation of the prepared cubic polynomial (Fritsch-Butland slopes); no fitting residual.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The instance snapshots coordinates and powers in its constructor, so repeated `at` calls reuse them without rebuilding. There is no hidden global cache; replacing the instance invalidates.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.slopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`AutoMovieGeometryPchip64.slopes` forwards stations and values to `src/internal/curve-interpolation/resolvePchipStationSlopes.ts#resolvePchipStationSlopes`, returning dy/dx at each station. It owns shared scalar PCHIP slope computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One slope per station is requested; one pass over adjacent secants.
- Shape construction: Inapplicable; no geometric shape built.
- Spatial queries: Inapplicable; direct one-dimensional stencil.
- Coupling: Adjacent secants and widths couple interior slopes; two-point sets use the common secant and zero/opposite-sign adjacent secants set interior slope to zero.
- Numerical decisions: Binary64 Fritsch–Butland/PCHIP arithmetic in `resolvePchipStationSlopes.ts` and helpers.
- Approximation: No approximation; the returned slopes define the cubic interpolant.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh array per call, no retained cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fromSecants

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`AutoMovieGeometryPchip64.fromSecants` forwards widths and secants to `src/internal/curve-interpolation/resolvePchipSlopes.ts#resolvePchipSlopes`, returning slopes with one more entry than intervals. It owns shared secant-to-slope resolution in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the slope array is requested; work walks the interval arrays once.
- Shape construction: Inapplicable; scalar slopes only.
- Spatial queries: Inapplicable; direct stencil.
- Coupling: Consecutive interval widths and secants are coupled through endpoint and interior slope formulas in `resolvePchipSlopes.ts`.
- Numerical decisions: Binary64 weighted harmonic-mean style PCHIP formula; inputs must be positive finite.
- Approximation: No approximation; exact PCHIP slope construction.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or preparation retained.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryPchip64.ts#AutoMovieGeometryPchip64.fieldSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`AutoMovieGeometryPchip64.fieldSlopes` forwards stations and three-component rows to `src/internal/curve-interpolation/resolvePchipFieldSlopes.ts#resolvePchipFieldSlopes`, applying scalar slope resolution per component. It owns shared field PCHIP slope computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One slope triple per station per row is requested; work scales with rows × stations.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Inapplicable; direct per-component loops.
- Coupling: Shared stations couple all rows/components; component slopes are resolved independently.
- Numerical decisions: Binary64 scalar slope arithmetic; station and component values must be finite.
- Approximation: No approximation; exact slope construction per component.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh nested arrays per call, no cache.
- satisfied: true

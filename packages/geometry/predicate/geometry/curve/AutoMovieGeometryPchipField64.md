# src/geometry/curve/AutoMovieGeometryPchipField64.ts#AutoMovieGeometryPchipField64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`AutoMovieGeometryPchipField64.prototype.at` forwards `(value, derivative)` to `src/internal/curve-interpolation/readPchipFieldAt.ts#readPchipFieldAt`, mapping boolean/0/1/2 derivative order and evaluating the componentwise field. It owns shared componentwise PCHIP field evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: A value, first- or second-derivative vector is requested; one interval lookup then evaluation per component.
- Shape construction: Inapplicable; the constructor `preparePchipField.ts` already built powers and derivative rows from cloned frozen supports.
- Spatial queries: Inapplicable; one-dimensional interval lookup over `x`.
- Coupling: The derivative argument is normalized (`2` vs truthy vs false) and coupled to the same interval selection as values; extrapolation beyond support uses the closest polynomial as documented.
- Numerical decisions: Binary64 polynomial evaluation in `readPchipFieldAt.ts`; interior knots choose the right interval; supplied slopes may overshoot by construction.
- Approximation: Exact evaluation of the prepared componentwise cubic; no hidden fitting error.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The instance freezes owned support copies and keeps prepared `coefficients`/`derivatives` for reuse across calls; no hidden cache or rebuild per read exists.
- satisfied: true

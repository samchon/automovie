# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.value

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`value` forwards an accepted outline and station to `src/internal/curve/engineViewOutlineRead/value.ts#value` (helper `valueAt.ts`), returning the scalar value without derivative work or qualified-reading allocation. It owns shared outline value reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one scalar value is requested; a single span/phase lookup and polynomial evaluation without jets.
- Shape construction: Inapplicable; scalar outline evaluation, no shape built.
- Spatial queries: Inapplicable; direct station lookup in the admitted outline.
- Coupling: Uses the outline's own interpolation/accepted domain; outside-domain or evaluation failures return `IAutoMovieResult` findings.
- Numerical decisions: Binary64 span evaluation in `value.ts`/`valueAt.ts`.
- Approximation: Evaluates the admitted source interpolation exactly as defined; no derivative/qualified jet approximation introduced.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the outline's prepared knots/interpolation without allocating jet data; stateless per query, no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`at` forwards an accepted outline and station to `src/internal/curve/engineViewOutlineRead/at.ts#at`, returning original value, parameter jets and explicitly available physical station jets. It owns shared outline jet reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the reading record (value, parameter jets, available station jets); evaluation selects one outline span and computes requested derivative orders.
- Shape construction: Inapplicable; scalar outline plus derivative records, no shape built.
- Spatial queries: Inapplicable; direct station lookup.
- Coupling: Station-to-span/parameter mapping (`readOutlineStation.ts`, `applyOutlineStation.ts`) couples polynomial coefficients to parameter/station jets; unavailable station derivatives are reported absent rather than approximated.
- Numerical decisions: Binary64 polynomial/jet evaluation in `at.ts`/`readOutlinePolynomial.ts`.
- Approximation: Exact jet evaluation of the admitted outline's declared interpolation; explicitly available station jets only, no invented derivatives.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the prepared outline without rebuilding; creates a fresh reading per call, no global cache.
- satisfied: true

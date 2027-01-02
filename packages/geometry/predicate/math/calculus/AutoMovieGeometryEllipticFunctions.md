# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.firstKind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`firstKind` forwards complementary parameter `m1` to `src/internal/special-functions/ellipticIntegrals.ts#firstKind`, returning the complete elliptic integral `K(m)` via the Cephes Hastings polynomial approximation and throwing for negative `m1`. It owns shared elliptic-integral evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only `K(m)` is requested; one polynomial/logarithm evaluation per call.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Complementary parameter and polynomial branch are coupled to the Cephes `ellpk` formulation; negative `m1` throws.
- Numerical decisions: Binary64 Cephes coefficients (shortest decimals matching Cephes doubles) and `log` in `ellipticIntegrals.ts`.
- Approximation: Uses the Cephes polynomial approximation with its documented coefficient set and domain behavior; no fit beyond the library port.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.secondKind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`secondKind` forwards parameter `m` to `src/internal/special-functions/ellipticIntegrals.ts#secondKind`, returning `E(m)` via the Cephes polynomial approximation and throwing for `m > 1`. It owns shared elliptic-integral evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only `E(m)` is requested; one polynomial/logarithm evaluation per call.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Parameter `m` selects the polynomial branch; out-of-domain `m > 1` throws.
- Numerical decisions: Binary64 Cephes coefficients and `log` in `ellipticIntegrals.ts`.
- Approximation: Uses the Cephes polynomial approximation with documented coefficients and domain; no additional fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state.
- satisfied: true

# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.prepareJacobi

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareJacobi` forwards parameter `m` to `src/internal/special-functions/ellipticIntegrals.ts#prepareJacobi`, returning a reader of `sn`, `cn`, `dn` and amplitude `phi` for argument `u`, with domain/AGM checks. It owns shared Jacobian elliptic function preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable reader is requested; AGM parameters are prepared once and each argument evaluates the four values.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Parameter `m` admits 0..1, AGM converges in nine terms, and backward recurrence couples the four outputs; failure to converge throws.
- Numerical decisions: Binary64 AGM/backward recurrence in `ellipticIntegrals.ts`, ported line-for-line from Cephes `ellpj`.
- Approximation: Uses Cephes/AGM construction with its nine-term convergence guard; nonconvergence/domain errors throw rather than returning unresolved values.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader owns the prepared AGM parameters for reuse across `u` calls; no global cache exists.
- satisfied: true

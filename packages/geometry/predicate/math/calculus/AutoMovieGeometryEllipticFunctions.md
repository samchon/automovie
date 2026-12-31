# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.firstKind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the complete elliptic integral of the first kind `K(m)` (`ellpk`, taking `m1 = 1 - m`) in `src/internal/special-functions/ellipticIntegrals/firstKind.ts` without caller-specific rules. Earlier checks passed on tabulated values, `m1 = 0 -> Infinity`, reciprocal modulus (`m1 > 1`), small `m1 = 1e-20`, and negative refusal in `src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts` (123 earlier Space cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `firstKind.ts`; evaluates only the scalar `K(m)` with zero heap allocations.
- Shape construction: Reviewed and inapplicable; scalar special function.
- Spatial queries: Reviewed and inapplicable; constant-time polynomial evaluation.
- Coupling: Reviewed and applied via Cephes Hastings polynomials (`polevl`) and single reciprocal transform for `m1 > 1`.
- Numerical decisions: Reviewed and applied in `src/internal/special-functions/ellipticIntegrals/firstKind.ts` (earlier result `45/45`): returns exact limit `0` for `m1 === Infinity` cleanly (`AutoMovieGeometryEllipticFunctions.test.ts`).
- Approximation: Reviewed and previously verified in `src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts` (earlier result, 42/42 matched); Cephes degree-10 Hastings polynomial matches independent AGM across 13 moduli from `1e-12` to `1 - 1e-12` within `1e-13` relative error and satisfies Legendre's relation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free closed-form evaluator (`AutoMovieGeometryEllipticFunctions.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `firstKind.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.secondKind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the complete elliptic integral of the second kind `E(m)` (`ellpe`) in `src/internal/special-functions/ellipticIntegrals/secondKind.ts` without caller-specific rules. Earlier checks passed on `m = 0, 0.5, 1, -1` and `m > 1` refusal in `src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts` (123 earlier Space cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `secondKind.ts`; computes only scalar `E(m)` with zero heap allocations.
- Shape construction: Reviewed and inapplicable; scalar special function.
- Spatial queries: Reviewed and inapplicable; constant-time polynomial evaluation.
- Coupling: Reviewed and applied via Cephes Hastings polynomials and single `m < 0` reciprocal transformation.
- Numerical decisions: Reviewed; `x = 1 - m` loses precision near `m -> 1` (inherent to taking `m` rather than `m1`), and `m = NaN` returns `NaN` without throwing.
- Approximation: Reviewed and previously verified in `src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts` (earlier result, 42/42 matched); Cephes Hastings polynomial matches independent AGM across 13 moduli in `(0, 1)` and negative parameters `[-10, -2.5, -0.5, -1e-4]` within `1e-13` relative error and satisfies Legendre's relation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free closed-form evaluator (`AutoMovieGeometryEllipticFunctions.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `secondKind.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.prepareJacobi

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared Jacobian elliptic function evaluation (`sn`, `cn`, `dn`, `phi`) at fixed parameter `m in [0, 1]` in `src/internal/special-functions/ellipticIntegrals/prepareJacobi.ts` without caller-specific rules.

The input is one parameter, and then any arguments. The result is the three elliptic functions and the amplitude at each argument. They are mathematical functions like the sine, so no body, unit or scale enters. `src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaSlope.ts` reads the tangent of a bent rod from them. All four values come out of one recurrence, so a reader that needs one of them pays for no separate work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareJacobi.ts`; runs the AGM recurrence once during preparation and executes only the backward Landen recurrence per `u` probe, with closed-form branches for `m < 1e-9` and `m >= 1 - 1e-10`.
- Shape construction: Reviewed and inapplicable; scalar special-function reader.
- Spatial queries: Reviewed and inapplicable; constant-depth recurrence.
- Coupling: Reviewed and applied by separating parameter-only AGM convergence from per-argument backward recurrence.
- Numerical decisions: Reviewed and applied in `prepareJacobi.ts`: `e = expBinary64(-|u|)` avoids `expBinary64(u)` overflow to `NaN` for `|u| > 709.78`, AGM guard is raised to `i >= 9`, and `sineOfHyperbola(u)` uses Taylor series near zero, previously verified in `AutoMovieGeometryEllipticFunctions.test.ts`.
- Approximation: Reviewed and previously verified in `src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts` (earlier result, 42/42 matched); `Math.sqrt` counting proves AGM runs once during `prepareJacobi(0.5)` (`>= 3` calls) and `0` times across 32 `u` probes with identical fresh-prepare parity, and dense sweeps across small-`m` (`0`, `1e-12`, `5e-10`), interior, and near-1 (`1 - 1e-9`, `1 - 1e-11`, `1`) regimes satisfy `sn^2 + cn^2 = 1`, `dn^2 + m * sn^2 = 1`, `sin(phi) = sn`, and `cos(phi) = cn`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls; computes AGM arrays (`a`, `c`, `scale`) once per `m` and reuses them plus closure-local `turned: Float64Array(2)` across repeated `u` probes (`AutoMovieGeometryEllipticFunctions.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `prepareJacobi.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

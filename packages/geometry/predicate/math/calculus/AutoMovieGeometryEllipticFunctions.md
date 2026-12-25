# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.firstKind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`firstKind`, `polevl`, `logBinary64`, `ELLPK_P`, `ELLPK_Q`, `ELLPK_C1`, `MACHEP`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `firstKind` (src/math/calculus/AutoMovieGeometryEllipticFunctions.ts:29) is decided solely by `m1` and the Cephes polynomial constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`firstKind`, `polevl`, `logBinary64`, `ELLPK_P`, `ELLPK_Q`, `ELLPK_C1`, `MACHEP`) was read in full. Method: Cephes/SciPy `ellpk` (`scipy/special/cephes/ellpk.c`, v1.11.4, Hastings minimax polynomials `ELLPK_P`/`ELLPK_Q`, asymptotic constant `ELLPK_C1 = ln(4)`, `MACHEP = 2^-53`, reciprocal-modulus transformation for `m1 > 1`, `Infinity` at `m1 = 0`, Sun `fdlibm` `logBinary64`). Refuses `m1 < 0`; no unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts against DLMF tabulated values (`m1 = 1, 0.5, 0.1`), asymptotic `1e-20`, `m1 = 0 -> Infinity`, reciprocal-modulus identities (`m1 = 2, 4`) and negative `m1` refusal.

- satisfied: true

# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.prepareJacobi

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareJacobi`, `sineOfHyperbola`, `MACHEP`, `asinBinary64`, `atanBinary64`, `cosBinary64`, `expBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareJacobi` (src/math/calculus/AutoMovieGeometryEllipticFunctions.ts:53) is decided solely by parameter `m`, argument `u` and the Cephes constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareJacobi`, `sineOfHyperbola`, `MACHEP`, `asinBinary64`, `atanBinary64`, `cosBinary64`, `expBinary64`, `sinBinary64`) was read in full. Method: Cephes/SciPy `ellpj` (`scipy/special/cephes/ellpj.c`, DLMF 22.20(ii) arithmetic-geometric mean and backward recurrence, bounded to 9 terms throwing on non-convergence; small-`m < 1e-9` and near-1 `m >= 0.9999999999` asymptotic expansions; `|u| <= 0.5` 8-term `sinh` Taylor series; `|dnfac| < 0.1` DLMF 22.20.5 fallback; Sun `fdlibm` trig/exp). Refuses `m` outside `[0, 1]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts across `m` spanning `[0, 1]` (endpoints, asymptotic regimes and AGM interior) and arguments `u`, checking `sn^2 + cn^2 = 1`, `dn^2 + m*sn^2 = 1`, quarter-period `K(0.5)` and out-of-range `m` refusals.

- satisfied: true

# src/math/calculus/AutoMovieGeometryEllipticFunctions.ts#AutoMovieGeometryEllipticFunctions.secondKind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`secondKind`, `polevl`, `logBinary64`, `ELLPE_P`, `ELLPE_Q`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `secondKind` (src/math/calculus/AutoMovieGeometryEllipticFunctions.ts:40) is decided solely by `m` and the Cephes polynomial constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`secondKind`, `polevl`, `logBinary64`, `ELLPE_P`, `ELLPE_Q`) was read in full. Method: Cephes/SciPy `ellpe` (`scipy/special/cephes/ellpe.c`, Hastings minimax polynomials `ELLPE_P`/`ELLPE_Q`, exact `E(1) = 1`, reciprocal-modulus transformation for `m < 0`, Sun `fdlibm` `logBinary64`). Refuses `m > 1`; no unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/calculus/AutoMovieGeometryEllipticFunctions.test.ts across `m = 0, 0.5, 1`, negative `m = -1` reciprocal identity and `m > 1` refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts#AutoMovieGeometryPeriodicCubic.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `createPeriodicCubic`, `enclosePeriodicCubicSpan`, `periodicCubicAllowance`, `periodicCubicCell`, `encloseOutwardInterval`, `pointOutwardInterval`, `addOutwardIntervals`, `subtractOutwardIntervals`, `multiplyOutwardIntervals`, `divideOutwardIntervals`, `adjacentFloat64`, `positiveModulo`, and `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts:17) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `createPeriodicCubic`, `enclosePeriodicCubicSpan`, `periodicCubicAllowance`, `periodicCubicCell`, `encloseOutwardInterval` and outward-interval helpers, `adjacentFloat64`, `positiveModulo`) was read in full. Method: uniform-knot C2 periodic cubic spline solving the strictly diagonally dominant cyclic system `M_{i-1} + 4 M_i + M_{i+1} = 6 (y_{i-1} - 2 y_i + y_{i+1})` by its factors `-(1 - z S^-1)(1 - z S) / z`, `z = sqrt(3) - 2`, one recursion forward and one back round the cycle (Unser 1999, *Splines: a perfect fit for signal and image processing*), combined with outward-rounded Bernstein-basis span range enclosure (`enclosePeriodicCubicSpan`) padded by the Higham `gamma_7` (`7 * eps / (1 - 7 * eps)`) 7-operation rounding allowance (`periodicCubicAllowance.ts:26`, Higham *Accuracy and Stability of Numerical Algorithms*). Refusal: `range()` throws on fewer than 3 samples or non-finite control values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryPeriodicCubic.test.ts, 'interpolates periodic samples across scales, wraps modulo 2pi and encloses its range outward', calls `create` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies interpolation, `+/-2pi` wrapping, outward range enclosure over 64 samples, and thrown refusals for `< 3` and `NaN` controls.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `createNaturalSpline`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:25) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `createNaturalSpline`) was read in full. Method: natural cubic spline tridiagonal system solved by Thomas elimination (`src/internal/curve-interpolation/createNaturalSpline.ts`, citing Burden and Faires *Numerical Analysis*), with `< 2` knot zero-curvature output and duplicate-knot non-finite behavior stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts, 'create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation', calls `create` across scales `1e-3`, `1`, `1e3` on affine and curved data through the public namespace and verifies the `< 2` knot zero-curvature degenerate case.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.derivative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`derivative`, `deriveNaturalSpline`, `locateSpan`, `searchSorted`, `naturalSplineSpanSlope`, `readNaturalSplineDerivative`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `derivative` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:53) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`derivative`, `deriveNaturalSpline`, `locateSpan`, `searchSorted`, `naturalSplineSpanSlope`, `readNaturalSplineDerivative`) was read in full. Method: natural cubic spline first and second derivatives on the binary-searched span, continuing with constant end tangent and zero second derivative beyond the end knots (`createNaturalSpline.ts` cites Burden and Faires *Numerical Analysis*). The numeral `6` in `naturalSplineSpanSlope.ts:11` is `3!` from the cubic spline second-derivative representation; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts, 'create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation', calls `derivative` across scales `1e-3`, `1`, `1e3` on affine, curved, and extrapolated queries through the public namespace; the derivative pair always exists for any spline.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `evaluateNaturalSpline`, `locateSpan`, `searchSorted`, `naturalSplineSpanSlope`, `readNaturalSplineValue`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:36) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `evaluateNaturalSpline`, `locateSpan`, `searchSorted`, `naturalSplineSpanSlope`, `readNaturalSplineValue`) was read in full. Method: Horner evaluation of the natural cubic spline on the binary-searched span with exact knot value at the right endpoint and straight-tangent continuation beyond the end knots (`createNaturalSpline.ts` cites Burden and Faires *Numerical Analysis*). The numeral `6` in `naturalSplineSpanSlope.ts:11` and `readNaturalSplineValue.ts:36` is `3!` from the cubic polynomial representation; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts, 'create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation', calls `evaluate` across scales `1e-3`, `1`, `1e3` at interior, knot, and extrapolated positions through the public namespace; the value always exists for any spline.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.jerk

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jerk`, `readNaturalSplineJerk`, `locateSpan`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jerk` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:77) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jerk`, `readNaturalSplineJerk`, `locateSpan`, `searchSorted`) was read in full. Method: piecewise-constant third derivative `(M_{k+1} - M_k) / (x_{k+1} - x_k)` on the binary-searched span and `0` beyond the end knots by definition of a cubic spline (`createNaturalSpline.ts` cites Burden and Faires *Numerical Analysis*). It holds no constant beyond 0 to 3, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts, 'create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation', calls `jerk` across scales `1e-3`, `1`, `1e3` against finite-differenced second derivative and verifies `0` beyond both end knots through the public namespace.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.periodic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`periodic`, `createPeriodicCubic`, `enclosePeriodicCubicSpan`, `periodicCubicAllowance`, `periodicCubicCell`, `encloseOutwardInterval` and outward-interval helpers, `adjacentFloat64`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `periodic` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:98) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`periodic`, `createPeriodicCubic`, `enclosePeriodicCubicSpan`, `periodicCubicAllowance`, `periodicCubicCell`, `encloseOutwardInterval` and outward-interval helpers, `adjacentFloat64`, `positiveModulo`) was read in full. Method: uniform-knot C2 periodic cubic spline solving `M_{i-1} + 4 M_i + M_{i+1} = 6 (y_{i-1} - 2 y_i + y_{i+1})` by one recursion forward and one back round the cycle (Unser 1999, *Splines: a perfect fit for signal and image processing*), with outward Bernstein-basis range enclosure padded by Higham `gamma_7` (`periodicCubicAllowance.ts:26`, Higham *Accuracy and Stability of Numerical Algorithms*). Refusal: `range()` throws on `< 3` or non-finite samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts, 'periodic reproduces periodic cosine samples and wraps identically across +/-2pi', calls `periodic` through the public namespace across all sample knots and shifted multiples of `2 * Math.PI`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `readNaturalSpline`, `locateSpan`, `searchSorted`, `naturalSplineSpanSlope`, `readNaturalSplineValue`, `readNaturalSplineDerivative`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `read` (src/geometry/curve/AutoMovieGeometryNaturalSpline.ts:61) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `readNaturalSpline`, `locateSpan`, `searchSorted`, `naturalSplineSpanSlope`, `readNaturalSplineValue`, `readNaturalSplineDerivative`) was read in full. Method: single-span-lookup evaluation of value, first derivative, and second derivative of a natural cubic spline (`createNaturalSpline.ts` cites Burden and Faires *Numerical Analysis*), matching `evaluate` and `derivative` on interior points, exact knots, and straight-tangent continuation. The numeral `6` in `readNaturalSpline.ts:35` and `37` is `3!` from the cubic representation; there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts, 'create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation', calls `read` across scales `1e-3`, `1`, `1e3` on affine, curved, and extrapolated queries through the public namespace and verifies agreement with `evaluate` and `derivative`.

- satisfied: true

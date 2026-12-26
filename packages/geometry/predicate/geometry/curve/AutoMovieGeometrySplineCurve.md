# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `evaluatePeriodicBSpline`, `constructionPhase`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/curve/AutoMovieGeometrySplineCurve.ts:46) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `evaluatePeriodicBSpline`, `constructionPhase`) was read in full. Method: closed uniform periodic cubic B-spline basis evaluation and first derivative (Farin *Curves and Surfaces for CAGD*) on wrapped phase `constructionPhase(t / 2pi, 1) * count`. Numerals `4` and `6` (`3!`) are exact uniform cubic B-spline polynomial coefficients. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometrySplineCurve.test.ts, 'interpolates, projects and evaluates periodic cubic B-spline positions and jets across scales', calls `evaluate` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies exact knot interpolation, `+/-2pi` wrapping, and derivative agreement.

- satisfied: true

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.interpolate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`interpolate`, `interpolatePeriodicBSpline`, `positiveModulo`, `PERIODIC_BSPLINE_KNOT_FILTER`, `powBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `interpolate` (src/geometry/curve/AutoMovieGeometrySplineCurve.ts:66) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`interpolate`, `interpolatePeriodicBSpline`, `positiveModulo`, `PERIODIC_BSPLINE_KNOT_FILTER`, `powBinary64`) was read in full. Method: O(N) periodic cubic B-spline knot interpolation via the analytical Green's function `sqrt(3) (sqrt(3) - 2)^|k|` of the cyclic knot filter `(P_{i-1} + 4 P_i + P_{i+1}) / 6` (Unser, Aldroubi and Eden, *B-Spline Signal Processing*, IEEE TSP 1993), truncated at `33` taps (`k = 0..32`, where `|sqrt(3) - 2|^32 < 1e-18 < Number.EPSILON`). Empty `samples` returns `[]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometrySplineCurve.test.ts, 'interpolates, projects and evaluates periodic cubic B-spline positions and jets across scales', calls `interpolate` through the public namespace across scales `1e-2`, `1`, `1e2` and on empty input (`[]`), verifying knot interpolation to `1e-11 * scale`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `jetPeriodicBSpline`, `constructionPhase`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jet` (src/geometry/curve/AutoMovieGeometrySplineCurve.ts:84) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `jetPeriodicBSpline`, `constructionPhase`) was read in full. Method: closed uniform periodic cubic B-spline value, 1st, and 2nd phase derivatives (Farin *Curves and Surfaces for CAGD*), scaling by `N / (2pi)` and `(N / 2pi)^2`. Numerals `4` and `6` (`3!`) are exact cubic B-spline basis coefficients. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometrySplineCurve.test.ts, 'interpolates, projects and evaluates periodic cubic B-spline positions and jets across scales', calls `jet` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying parity with `evaluate`, `+/-2pi` periodicity, and 1st/2nd finite-difference derivatives.

- satisfied: true

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.project

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`project`, `projectPeriodicBSpline`, `periodicBSplineWeights`, `preparePeriodicBSplineTurns`, `transformPeriodicBSplineValues`, `positiveModulo`, `cosBinary64`, `sinBinary64` and their `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `project` (src/geometry/curve/AutoMovieGeometrySplineCurve.ts:113) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`project`, `projectPeriodicBSpline`, `periodicBSplineWeights`, `preparePeriodicBSplineTurns`, `transformPeriodicBSplineValues`, `cosBinary64`, `sinBinary64`) was read in full. Method: circulant normal-equations least-squares periodic cubic B-spline projection solved via discrete Fourier diagonalization, with optional Eilers–Marx 2nd-difference P-spline penalty stencil `[1, -4, 6, -4, 1]` calibrated to half-response at `cutoff` cycles per section (`projectPeriodicBSpline.ts`, Eilers & Marx 1996). Throws `Error` when `M % count !== 0` or `cutoff` is outside `(0, count / 2]` (including `NaN`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometrySplineCurve.test.ts, 'interpolates, projects and evaluates periodic cubic B-spline positions and jets across scales', calls `project` through the public namespace across scales `1e-2`, `1`, `1e2` with and without `cutoff`, and verifies thrown refusal on non-multiple sample counts and invalid/`NaN` cutoffs.

- satisfied: true

# src/geometry/curve/AutoMovieGeometrySplineCurve.ts#AutoMovieGeometrySplineCurve.width

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`width`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `width` (src/geometry/curve/AutoMovieGeometrySplineCurve.ts:34) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`width`) was read in full. Method: one coefficient block per coordinate. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometrySplineCurve.test.ts, 'interpolates, projects and evaluates periodic cubic B-spline positions and jets across scales', calls `width` through the public namespace across control counts `8` and `12`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `engineViewParameter/prepare`, `engineViewParameter/at`, `engineViewHermite/create`, `AutoMovieGeometryNaturalSpline.create`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the outline's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `engineViewHermite/create`, `AutoMovieGeometryNaturalSpline.create`) was read in full. Method: prepares natural cubic spline (`AutoMovieGeometryNaturalSpline.create`) or C2 quintic Hermite polynomial spans (`engineViewHermite/create`, degree-5 coefficients `5`/`6`/`20`) in the declared station/root/angle parameter with dimensionless `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` endpoint admission; returns structured refusal on invalid knots or range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutline.test.ts across scales `0.1`, `1`, `10` plus `< 2` knots refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.criticalStations

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`criticalStations`, `interiorQuadraticRoots`, `engineViewHermite/critical`, `engineViewParameter/station`, `rootsViewPolynomial`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`criticalStations`, `interiorQuadraticRoots`, `engineViewHermite/critical`, `rootsViewPolynomial`) was read in full. Method: isolates interior zero-slope roots per span via exact quadratic (`1/6` cubic spline derivative) or quartic Bernstein subdivision (`rootsViewPolynomial`, `64`-step bisection), inverting parameters analytically via `engineViewParameter/station`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutline.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.distanceStations

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`distanceStations`, `rootsViewPolynomial`, `engineViewParameter/{at,station}`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`distanceStations`, `rootsViewPolynomial`, `refuseGeometry`) was read in full. Method: forms normalized stationarity polynomials `d/dt |(s(t) - s0, y(t) - y0)|^2 = 0` (`1/6` cubic coefficients) and isolates roots on `[0, 1]` via `rootsViewPolynomial`; refuses angle parameters, non-finite inputs, or out-of-domain bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutline.test.ts across scales `0.1`, `1`, `10` plus `NaN` target and out-of-domain refusals.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.scale

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`scale`) was read in full. Method: scales knot stations and parameter endpoints by positive finite `stationScale` and values, jets and range bounds by finite `valueScale` (swapping range bounds when negative); throws on nonpositive or non-finite scales. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutline.test.ts across scales `0.1`, `1`, `10` plus `NaN` `stationScale` refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.supportStations

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`supportStations`, `rootsViewPolynomial`, `rootsViewSinPolynomial`, `engineViewParameter/{at,station}`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`supportStations`, `rootsViewPolynomial`, `rootsViewSinPolynomial`) was read in full. Method: solves `slope * ds/dx + valueScale * dy/dx = 0` on each span using `rootsViewPolynomial` (station/root) or `rootsViewSinPolynomial` (angle, `64`-step bisection); refuses non-finite coefficients or out-of-domain intervals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewOutline.test.ts across scales `0.1`, `1`, `10` plus `NaN` slope and out-of-domain refusals.

- satisfied: true

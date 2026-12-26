# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `integrate`, `prepareFirstAtOrAfter`, `prepareMinimumJerk`, `smootherstepRate`, `smootherstepAcceleration`, `AutoMovieGeometrySolidVector`, `AutoMovieGeometryViewAxisJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `integrate`, `smootherstepRate`, `smootherstepAcceleration`) was read in full. Method: Rodrigues rotation transport with quintic smootherstep `10 x^3 - 15 x^4 + 6 x^5` (`rate` coeff `30`, `acceleration` coeff `60`, `4 h^2` denominator) and `8`-panel 10-point Gauss-Legendre turn displacement quadrature (`integrate`), supplying exact C2 frame values and station jets.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.integrate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`integrate`, `GAUSS`, `PANELS`, `prepareMinimumJerk`, `rotate`, `AutoMovieGeometrySolidVector`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`integrate`, `GAUSS`, `PANELS`, `rotate`) was read in full. Method: `PANELS = 8` composite 10-point Gauss-Legendre quadrature (`GAUSS` exact abscissas/weights on `[-1, 1]`, degree 19) integrating the Rodrigues-rotated unit tangent over `[0, length]`. No tolerance or adaptive cap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `integrate`, `AutoMovieGeometryAxisDirection.unit`, `AutoMovieGeometrySolidVector`, `atan2Binary64`, `hypotBinary64`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `integrate`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: validates segment separations, interior turn angles (`< pi - 1e-9`), nonnegative finite half-lengths, symmetric bisector setbacks (`integrate`), segment setback clearance, and finite cumulative arclength, returning structured `refuseGeometry` diagnostics on any broken premise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewJointedPath.test.ts across scales `0.1`, `1`, `10` plus `< 2` centres, coincident, opposite-turn, `NaN` half-length and overrun-setback refusals.

- satisfied: true

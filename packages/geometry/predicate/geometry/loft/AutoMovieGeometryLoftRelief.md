# src/geometry/loft/AutoMovieGeometryLoftRelief.ts#AutoMovieGeometryLoftRelief.along

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`along`, `direction`, `bearing`, `field`, `width`, `positiveModulo`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `along` (src/geometry/loft/AutoMovieGeometryLoftRelief.ts:94) is decided solely by the relief's axis/turn/bearing nets, station and phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`along`, `direction`, `bearing`, `field`, `width`, `positiveModulo`, `cosBinary64`, `sinBinary64`) was read in full. Method: dispatches to `bearing` when a direction field is declared, otherwise returns the unit `direction` vector (`cosBinary64`/`sinBinary64`). Refuses malformed `bearing` declarations via `refuseGeometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftRelief.test.ts across fixed, turning and bearing-field reliefs, matching `direction` and `bearing.direction`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftRelief.ts#AutoMovieGeometryLoftRelief.bearing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bearing`, `field`, `refuseGeometry`, `AutoMovieGeometrySolidVector.combine`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bearing` (src/geometry/loft/AutoMovieGeometryLoftRelief.ts:130) is decided solely by the relief's orthonormal axes, angle B-spline nets, station and phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bearing`, `field`, `refuseGeometry`, `AutoMovieGeometrySolidVector.combine`, `cosBinary64`, `sinBinary64`) was read in full. Method: spherical turn/tilt parameterization `e = cos(psi) (cos(phi) a + sin(phi) b) + sin(psi) (a x b)` with exact first and second chain-rule partials from uniform cubic B-spline angle nets (`field`, Sun `fdlibm` `cosBinary64`/`sinBinary64`). Refuses missing `turn` or wrong net sizes (`rows * columns`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftRelief.test.ts checking unit direction, agreement with `along`, and refusals on omitted `turn` and wrong-length `bearing.turn`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftRelief.ts#AutoMovieGeometryLoftRelief.direction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`direction`, `width`, `positiveModulo`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `direction` (src/geometry/loft/AutoMovieGeometryLoftRelief.ts:77) is decided solely by the relief's axis, optional turn vector, phase window and query phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`direction`, `width`, `positiveModulo`, `cosBinary64`, `sinBinary64`) was read in full. Method: constant axis when `turn` is omitted, else planar rotation `cos(t - c) a + sin(t - c) b` about window midpoint `c` with exact first and second derivatives (`e_t`, `e_tt = -e`, Sun `fdlibm` `cosBinary64`/`sinBinary64`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftRelief.test.ts across fixed and turning reliefs at centre and off-centre phases against central differences.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftRelief.ts#AutoMovieGeometryLoftRelief.height

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`height`, `basis`, `jet`, `width`, `positiveModulo`, `periodicBSplineWeights`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `height` (src/geometry/loft/AutoMovieGeometryLoftRelief.ts:30) is decided solely by the relief's control net, windows, station and phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`height`, `basis`, `jet`, `width`, `positiveModulo`, `periodicBSplineWeights`) was read in full. Method: tensor-product uniform cubic B-spline (`4x4` support, `1/6` basis) returning `[0, 0, 0]` outside the station or phase window and delegating to `jet` when a station `shift` net is present.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftRelief.test.ts across centre peak, interior central-difference slopes, window edges and outside stations/phases returning `[0, 0, 0]`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftRelief.ts#AutoMovieGeometryLoftRelief.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `field`, `basis`, `width`, `positiveModulo`, `periodicBSplineWeights`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jet` (src/geometry/loft/AutoMovieGeometryLoftRelief.ts:56) is decided solely by the relief's height/shift control nets, windows, station and phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `field`, `basis`, `width`, `positiveModulo`, `periodicBSplineWeights`) was read in full. Method: second-order chain rule for `d(s + D(s, t), t)` over tensor-product uniform cubic B-spline nets (`4x4` support, `1/6` basis), returning six zeros outside the station window.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftRelief.test.ts against central differences of first and second partials, zero-shift identity and nonzero station-shift evaluation.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftRelief.ts#AutoMovieGeometryLoftRelief.width

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`width`, `width`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `width` (src/geometry/loft/AutoMovieGeometryLoftRelief.ts:142) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`width`, `width`, `positiveModulo`) was read in full. Method: the period 2 pi of a phase window. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftRelief.test.ts across equal endpoints (`2*pi` full turn) and wrap-around intervals `(6, 0.5)`.

- satisfied: true

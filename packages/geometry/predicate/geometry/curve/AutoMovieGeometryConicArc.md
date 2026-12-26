# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.curvature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`curvature`, `fieldCurvature`, `weight`, `NUMBER`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`curvature`, `fieldCurvature`, `weight`, `NUMBER`) was read in full. Method: exact endpoint curvature `a / (2 w^2 b^2)` with `w = r / (1 - r)` of a rational quadratic Bézier arc from `(a, 0)` through `(a, b)` to `(0, b)` (Farin 2002). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts checking exact `1 / R` curvature on quarter circles across scales `1e-2` to `1e2`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.guide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`guide`, `interiorGuide`, `evaluate`, `weight`, `pointBasis`, `restorePoint`, `velocity`, `norm`, `NUMBER`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`guide`, `interiorGuide`, `evaluate`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: exact rational-quadratic Bézier position and first/second polar derivatives via quotient rule and Cartesian-to-polar chain rule (using V8/fdlibm `atan2Binary64` and `hypotBinary64`), with closed-form endpoint formulas at `t = 0, 1`. Constant `4` comes from `d^2/dt^2[(1-t)^2 + 2wt(1-t) + t^2] = 4 - 4w`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts across endpoint (`t = 0`) and interior (`t = 0.5`) guides on anisotropic quarter ellipses across scales `1e-2` to `1e2`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`locate`, `guide`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`, `logBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`locate`, `guide`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`, `logBinary64`) was read in full. Method: closed-form quadratic ray inversion (`half`) with reflection near `phi = pi/2`, exact rational-quadratic point/tangent/polar jet and log-curvature via V8/fdlibm binary64 operations, returning `null` outside `[0, pi/2]` or for `NaN`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts across endpoints and interior angles on quarter circles at scales `1e-2` to `1e2`, plus `null` for out-of-quarter and `NaN` phases.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.parameter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`parameter`, `weight`, `half`, `NUMBER`, `sinBinary64`, `cosBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`parameter`, `weight`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`) was read in full. Method: closed-form quadratic root of `y(t)/x(t) = tan(phi)` via Citardauq stable formula `ratio / (q + hypot(q, sqrt(ratio)))` (`half`) and V8/fdlibm `sinBinary64`/`cosBinary64`/`hypotBinary64`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts across endpoints and interior angles on quarter circles at scales `1e-2` to `1e2`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`) was read in full. Method: closed-form ray inversion (`half`) and gauge-scaled rational quadratic Bézier evaluation using V8/fdlibm `sinBinary64`/`cosBinary64`/`hypotBinary64`, returning `null` outside `[0, pi/2]` or for `NaN`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts verifying `(R cos phi, R sin phi)` across scales `1e-2` to `1e2`, plus `null` outside `[0, pi/2]` and on `NaN`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.polar

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`polar`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`polar`, `hypotBinary64`) was read in full. Method: exact Cartesian-to-polar second-order chain rule on a 6-tuple `[x, y, x', y', x'', y'']` (`4`, `5` are the second-derivative tuple indices) normalized by `hypotBinary64`, returning `null` at the origin or when `dphi/dt <= 0`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts on a unit-circle jet plus `null` at the origin and at zero phase speed.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radius`, `locate`, `outside`, `guide`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`, `logBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radius`, `locate`, `outside`) was read in full. Method: returns `locate(a, b, r, phi).radial` and throws `outside(phi)` when `phi` lies outside `[0, pi/2]` or is `NaN`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts matching `locate().radial` across scales `1e-2` to `1e2` and throwing on out-of-quarter and `NaN` phases.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.speed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`speed`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`speed`, `hypotBinary64`) was read in full. Method: Euclidean norm (`hypotBinary64`) of the analytic rational-quadratic Bézier velocity derivative `dC/dt`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts confirming positive finite speed on anisotropic ellipses across scales `1e-2` to `1e2`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `inverse`, `outside`, `fieldPoint`, `pointBasis`, `restorePoint`, `refuseGeometry`, `NUMBER`, `half`, `sinBinary64`, `cosBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `inverse`, `fieldPoint`, `refuseGeometry`) was read in full. Method: closed-form quadratic ray inversion (`inverse`) and Euclidean radius `hypotBinary64(x, y) * scale`, returning a structured `IAutoMovieResult` refusal when `phi` is outside `[0, pi/2]`, `NaN` or yields nonpositive radius. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/curve/AutoMovieGeometryConicArc.test.ts across quarter circles at scales `1e-2` to `1e2` and structured `success: false` refusals outside `[0, pi/2]` and on `NaN`.

- satisfied: true

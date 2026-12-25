# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `prepare`, `curvature`, `weight`, `end`, `norm`, `NUMBER`, `refuseGeometry`, `atan2Binary64`, `cbrtBinary64`, `expBinary64`, `logBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:40) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `prepare`, `curvature`, `weight`, `end`, `norm`, `NUMBER`, `refuseGeometry`, `atan2Binary64`) was read in full. Method: convex rational cubic G2 end approximation with weights `[1, u0 / tau^(2/3), u0 / tau^(1/3), 1]` (`AutoMovieGeometryConicHermite.ts`, citing Habib and Sakai 2001, p. 341). The `1e-7` relative radial budget and factor `4` in `end.ts:44,47` enforce same-ray radial separation `<= 4 T^2 hypot(a, b) <= 1e-7 a b / (a + b)`. Returns `{ success: true, value: null }` when `shared === own`, or a structured geometry refusal on nonpositive/out-of-range/`NaN` inputs or degenerate weights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs' (and `AutoMovieGeometryConicHermiteField.test.ts`), calls `create` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies `null` when `shared === own`, and verifies structured refusal on invalid and `NaN` inputs.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `powBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jet` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:61) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `powBinary64`) was read in full. Method: rational cubic Bezier quotient rule for position and first two derivatives in unit parameter `t` (Farin *Curves and Surfaces for CAGD*; `jet.ts`). Numerals `4`, `6`, `12`, `18` are the 4 control points and exact 1st/2nd derivatives of the degree-3 Bernstein basis polynomials. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs', calls `jet` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies exact endpoint Cartesian coordinates.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`locate`, `locateReading`, `projective`, `direction`, `ray`, `polarGeometry`, `logSum`, `sumAtMaximum`, `norm`, `bracketedBisection`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `locate` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:82) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`locate`, `locateReading`, `projective`, `direction`, `ray`, `polarGeometry`, `logSum`, `sumAtMaximum`, `bracketedBisection`) was read in full. Method: log-odds clock bisection (`bracketedBisection` to `span * 2^-62.5`) over max-shifted log-sum-exp projective evaluation (`sumAtMaximum.ts`, Blanchard, Higham and Higham 2021) and exact cubic polar geometry (`ray.ts`, `polarGeometry.ts`). Rejects out-of-range/`NaN` angles, residual above `128 * Number.EPSILON * (1 + |clock| + maxAbsWeightLog) * patch.angle`, or non-advancing tangents (`cross <= 0`) with `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs', calls `locate` through the public namespace across scales `1e-2`, `1`, `1e2` at start, interior, and end angles, and verifies `null` for negative, oversized, and `NaN` angles.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `locateReading`, `projective`, `sumAtMaximum`, `bracketedBisection`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:90) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `locateReading`, `projective`, `sumAtMaximum`, `bracketedBisection`) was read in full. Method: returns the Cartesian point `[x, y]` of `locateReading` (log-odds clock bisection to `span * 2^-62.5` with `128 * eps` residual gate and max-shifted log-sum-exp; Blanchard, Higham and Higham 2021), returning `null` for out-of-range, `NaN`, or unreached angles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs', calls `point` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying parity with `locate` and `null` on invalid/`NaN` angles.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `curvature`, `weight`, `end`, `norm`, `refuseGeometry`, `atan2Binary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:50) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `curvature`, `weight`, `end`, `norm`, `refuseGeometry`, `atan2Binary64`) was read in full. Method: algebra-generic convex rational cubic G2 end construction (Habib and Sakai 2001, p. 341) operating identically over `NUMBER` or 6-lane source-Hessian `AD` algebras, using the `1e-7` radial budget and factor `4` bound in `end.ts:44,47`. Returns `null` when `shared === own` or a geometry refusal on invalid/`NaN` inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs', calls `prepare` through the public namespace in `AD` algebra across scales `1e-2`, `1`, `1e2`, verifying exact primal parity with `create`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radius`, `locate`, `unread`, `locateReading`, `projective`, `direction`, `ray`, `polarGeometry`, `logSum`, `sumAtMaximum`, `norm`, `bracketedBisection`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `radius` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:74) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radius`, `locate`, `unread`, `locateReading`, `projective`, `direction`, `ray`, `polarGeometry`) was read in full. Method: returns the polar jet `[r, r', r'']` of `locate` (log-odds clock bisection to `span * 2^-62.5` with `128 * eps` residual gate; Blanchard, Higham and Higham 2021) and throws `Error` via `unread` whenever `locate` returns `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts, 'a positive rational clock cannot change the geometric curve or its polar jet', and src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs', call `radius` through the public namespace across aspects 1–64, scales `1e-3` to `1e3`, and verify thrown refusal on out-of-range and `NaN` angles.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `locateReading`, `unread`, `refuseGeometry`, `hypotBinary64`, `projective`, `sumAtMaximum`, `bracketedBisection`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `value` (src/geometry/curve/AutoMovieGeometryConicHermite.ts:98) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `locateReading`, `unread`, `refuseGeometry`, `hypotBinary64`) was read in full. Method: computes the Euclidean radius `hypotBinary64(x, y)` (or exact `patch.extent` at `"first"`) from `locateReading`, returning a structured geometry failure whenever `locateReading` returns `null` or the radius is not positive finite (`!(value > 0)`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermite.test.ts, 'creates and prepares G2 conic ends, evaluates jets/rays/points/radii across scales and refuses invalid inputs', calls `value` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying parity with `radius` and structured failure on out-of-range and `NaN` angles.

- satisfied: true

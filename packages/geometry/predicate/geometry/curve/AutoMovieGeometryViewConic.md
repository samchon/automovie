# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `geometry`, `build`, `end`, `curvature`, `weight`, `norm`, `turned`, `CIRCLE_TURN_PARAMETERS`, `ELLIPSE`, `bracketedBisection`, `NUMBER`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/curve/AutoMovieGeometryViewConic.ts:23) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `geometry`, `build`, `end`, `turned`, `CIRCLE_TURN_PARAMETERS`, `ELLIPSE`, `bracketedBisection`) was read in full. Method: constructs 4 rational quadratic conic quarters (`build.ts`) with optional convex rational cubic G2 end patches (Habib and Sakai 2001) only where guide curvature is below the conic's own curvature, plus a 17-point (`0..16`, midpoint `8`, `0.5`) native-turn quadrature partition (`turned.ts`, `bracketedBisection` to `2^-60`, precomputed in `CIRCLE_TURN_PARAMETERS` for circular quadrants with `ELLIPSE = sqrt(2) - 1`). Invalid inputs return a curve with non-null `failure` and empty `quarters`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `create` through the public namespace across scales `1e-2`, `1`, `1e2` with mixed exact and G2-patched quarters and verifies structured `failure` on nonpositive extents.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `selectPiece`, `engineConicArc/point`, `engineConicHermite/point`, `locateReading`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/curve/AutoMovieGeometryViewConic.ts:61) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `selectPiece`, `engineConicArc/point`, `engineConicHermite/point`) was read in full. Method: folds periodic angle `phi` modulo `2pi` into one of the `4` quarters (`selectPiece.ts`) and reads the Cartesian point from either the rational conic arc or the start/end G2 Hermite patch (swapping `[y, x]` on `"end"`). Returns `null` on failed curves, non-finite `phi`, or unreached rays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `point` through the public namespace across scales `1e-2`, `1`, `1e2`, all quarters, negative/`+2pi` phases, failed curves (`null`), and non-finite `phi` (`null`).

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.primal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`primal`, `projectedPatch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `primal` (src/geometry/curve/AutoMovieGeometryViewConic.ts:69) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`primal`, `projectedPatch`) was read in full. Method: pure structural projection extracting the primal numeric value `ops.value(...)` of each extent, shoulder, guide, curvature, and optional start/end patch without recomputation (`primal.ts`, `projectedPatch.ts`). Holds no constants above 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `primal` through the public namespace across scales `1e-2`, `1`, `1e2` on curves with both exact and G2-patched quarters.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radius`, `read`, `unread`, `guide`, `half`, `selectPiece`, `engineConicHermite/locate`, `engineConicArc/locate`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `radius` (src/geometry/curve/AutoMovieGeometryViewConic.ts:37) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radius`, `read`, `unread`, `guide`, `half`) was read in full. Method: folds periodic `phi` modulo `2pi` into `4` quarters, delegating G2 end patches to `read` and evaluating conic quarters analytically by rational quadratic quotient rule with fast-path `Math.sqrt(c0^2 + c1^2)` inside `(1e-150, 1e150)` and `hypotBinary64` outside to avoid overflow/underflow (`radius.ts:85`). Throws `Error` via `unread` on failed curves, non-finite `phi`, or unreached rays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `radius` through the public namespace across scales `1e-2`, `1`, `1e2`, periodic `+/-2pi` shifts, and verifies thrown refusal on failed curves and non-finite `phi`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `selectPiece`, `engineConicArc/locate`, `engineConicHermite/locate`, `orient`, `NUMBER`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `read` (src/geometry/curve/AutoMovieGeometryViewConic.ts:53) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `selectPiece`, `engineConicArc/locate`, `engineConicHermite/locate`, `orient`) was read in full. Method: folds periodic `phi` into `4` quarters (`selectPiece.ts`), locates the ray on the conic arc or start/end G2 Hermite patch (reflecting `"end"` back via `orient`), and restores exact guide curvature at `local === 0`. Returns `null` on failed curves, non-finite `phi`, or unreached rays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `read` through the public namespace across scales `1e-2`, `1`, `1e2`, all quarters, negative/`+2pi` phases, and verifies `null` on failed curves and non-finite `phi`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.samples

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`samples`, `guide`, `read`, `selectPiece`, `engineConicArc/locate`, `engineConicHermite/locate`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `samples` (src/geometry/curve/AutoMovieGeometryViewConic.ts:81) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`samples`, `guide`, `read`) was read in full. Method: collects sorted unique boundary and native-turn quadrature observation angles across all `4` quarters (`samples.ts:17`) and reads each via `read`, omitting unread angles and returning `[]` for failed curves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `samples` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies strictly increasing angles in `[0, 2pi)`, and verifies `[]` for failed curves.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewConic.ts#AutoMovieGeometryViewConic.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `selectPiece`, `unread`, `refuseGeometry`, `engineConicArc/value`, `engineConicHermite/value`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `value` (src/geometry/curve/AutoMovieGeometryViewConic.ts:45) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `selectPiece`, `unread`, `refuseGeometry`, `engineConicArc/value`, `engineConicHermite/value`) was read in full. Method: folds `phi` into `4` quarters (`selectPiece.ts`) and returns the exact guide extent at `local === 0` or the radial value from the selected conic arc / G2 Hermite patch. Returns a structured geometry failure on failed curves, non-finite `phi`, nonpositive extent, or unreached rays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewConic.test.ts, 'creates, evaluates, samples and projects periodic four-quarter conics across scales and refuses invalid curves/phases', calls `value` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying parity with `radius` and structured refusal on failed curves and non-finite `phi`.

- satisfied: true

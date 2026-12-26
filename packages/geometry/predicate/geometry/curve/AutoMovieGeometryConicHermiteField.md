# src/geometry/curve/AutoMovieGeometryConicHermiteField.ts#AutoMovieGeometryConicHermiteField.direction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`direction`, `norm`, `logSum`, `sumAtMaximum`, `logBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `direction` (src/geometry/curve/AutoMovieGeometryConicHermiteField.ts:36) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`direction`, `norm`, `logSum`, `sumAtMaximum`, `logBinary64`) was read in full. Method: exact unit tangent and log-speed of a monotone rational cubic via positive pairwise projective sums `(j - i) p_i p_j (P_j - P_i)` evaluated in max-shifted log-sum-exp arithmetic (`sumAtMaximum.ts`, Blanchard, Higham and Higham 2021) and frozen-gauge norm (`norm.ts`). Numeral `4` is the control-point count of the cubic. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts, 'evaluates logSum, direction, ray, read and missing-clock refusals across scales', calls `direction` through the public namespace across scales `1e-2`, `1`, `1e2` at `"first"`, `"interior"`, and `"last"` positions and verifies unit tangent length.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermiteField.ts#AutoMovieGeometryConicHermiteField.logSum

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`logSum`, `logSum`, `sumAtMaximum`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `logSum` (src/geometry/curve/AutoMovieGeometryConicHermiteField.ts:12) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`logSum`, `logSum`, `sumAtMaximum`) was read in full. Method: max-shifted log-sum-exp (`src/internal/conic/engineConicHermiteField/sumAtMaximum.ts`, citing Blanchard, Higham and Higham 2021), with the empty-list `-Infinity` result stated on the public comment.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts, 'evaluates logSum, direction, ray, read and missing-clock refusals across scales', calls `logSum` through the public namespace on empty (`-Infinity`) and large-magnitude (`[700, 700]`) inputs.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermiteField.ts#AutoMovieGeometryConicHermiteField.projective

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`projective`, `sumAtMaximum`, `logBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `projective` (src/geometry/curve/AutoMovieGeometryConicHermiteField.ts:25) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`projective`, `sumAtMaximum`, `logBinary64`) was read in full. Method: log-odds projective evaluation of a 4-control rational cubic pivoted at the maximum-probability control point with max-shifted log-sum-exp normalization (`sumAtMaximum.ts`, Blanchard, Higham and Higham 2021). Exact endpoints bypass the clock; throws `Error` for an `"interior"` reading without a clock.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts, 'a positive rational clock cannot change the geometric curve or its polar jet' and 'evaluates logSum, direction, ray, read and missing-clock refusals across scales', call `projective` through the public namespace across scales, aspects, clocks `-700..700` in both `NUMBER` and `AD` algebras, and verify thrown refusal for missing interior clock.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermiteField.ts#AutoMovieGeometryConicHermiteField.ray

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`ray`, `direction`, `logSum`, `sumAtMaximum`, `norm`, `polarGeometry`, `NUMBER`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `ray` (src/geometry/curve/AutoMovieGeometryConicHermiteField.ts:59) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ray`, `direction`, `logSum`, `sumAtMaximum`, `norm`, `polarGeometry`, `NUMBER`) was read in full. Method: computes signed curvature from the 4-term positive cubic area-determinant expansion in log space (`logSum`, Blanchard, Higham and Higham 2021) and transforms point/tangent/curvature to the polar jet `[rho, drho/dphi, d2rho/dphi2]` via `polarGeometry`. Returns `null` where `cross <= 0` (tangent does not advance in phase).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts, 'evaluates logSum, direction, ray, read and missing-clock refusals across scales', calls `ray` through the public namespace across scales `1e-2`, `1`, `1e2` at `"first"`, `"interior"`, and `"last"` positions.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicHermiteField.ts#AutoMovieGeometryConicHermiteField.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `log3`, `logSum3`, `refuseGeometry`, `expBinary64`, `logBinary64` and their `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `read` (src/geometry/curve/AutoMovieGeometryConicHermiteField.ts:46) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `log3`, `logSum3`, `refuseGeometry`, `expBinary64`, `logBinary64`) was read in full. Method: scalarized forward-mode 2nd-order automatic differentiation (6-lane `[v, ds, dp, dss, dsp, dpp]` jets, Griewank & Walther *Evaluating Derivatives*) of `projective` and `direction` at a fixed primal log-odds clock using max-shifted log-sum-exp (`Blanchard, Higham and Higham 2021`). Buffer size `90` and offsets `6`, `24`, `48`, `66`, `84`, `87` pack 4 raw 6-jets, 4 log 6-jets, 6+6 pairwise 3-jets, and 2 scratch log-sums. Refuses with a structured measurement error when `position === "interior"` and `ray.clock === null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts, 'evaluates logSum, direction, ray, read and missing-clock refusals across scales', calls `read` through the public namespace across scales `1e-2`, `1`, `1e2` at `"first"`, `"interior"`, and `"last"` positions and verifies structured refusal when `ray.clock === null`.

- satisfied: true

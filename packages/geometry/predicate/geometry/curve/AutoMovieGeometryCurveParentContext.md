# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.bind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bind`, `bindCurveParentBoundary`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bind` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:124) is decided by its arguments, the context maps and revision string.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bind`, `bindCurveParentBoundary`) was read in full. Method: authenticates a frozen boundary publication token by identity and consumer region/bone/revision match; an unknown, foreign, or mismatched token throws. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `bind` through the public class across scales `1e-2`, `1`, `1e2` and verifies thrown refusal on mismatched consumers.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.direction

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`direction`, `readCurveParentDirection`, `dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `direction` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:53) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`direction`, `readCurveParentDirection`, `dot`) was read in full. Method: proper 3x3 orthogonal rotation into world coordinates; an unknown bone throws. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `direction` through the public class across scales `1e-2`, `1`, `1e2`, parent and child rotated frames, and unknown-bone refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frame`, `readCurveParentFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `frame` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:97) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frame`, `readCurveParentFrame`) was read in full. Method: returns an independent copy of a resolved world frame; an unknown bone throws. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `frame` through the public class across scales and verifies thrown refusal on unknown bones.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inverseDirection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverseDirection`, `readInverseCurveParentDirection`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverseDirection` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:75) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverseDirection`, `readInverseCurveParentDirection`) was read in full. Method: transpose rotation back to local frame; an unknown bone throws. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `inverseDirection` through the public class across scales `1e-2`, `1`, `1e2`, verifying exact round-trip with `direction` and unknown-bone refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.inversePoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inversePoint`, `transformInverseCurveParentPoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inversePoint` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:86) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inversePoint`, `transformInverseCurveParentPoint`) was read in full. Method: subtracts world translation and applies transpose rotation back to local coordinates; an unknown bone throws. It holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `inversePoint` through the public class across scales `1e-2`, `1`, `1e2`, verifying round-trip with `point` and unknown-bone refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `transformCurveParentPoint`, `AutoMovieGeometryMatrix4.transformPoint`, `transformPoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:64) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `transformCurveParentPoint`, `AutoMovieGeometryMatrix4.transformPoint`) was read in full. Method: column-major 4x4 homogeneous affine point transform (`transformPoint.ts` indices `4`, `5`, `6`, `8`, `9`, `10`, `12`, `13`, `14`), throwing on unknown bones or non-finite output coordinates. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `point` through the public class across scales `1e-2`, `1`, `1e2` and verifies unknown-bone refusal.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveParentContext.ts#AutoMovieGeometryCurveParentContext.prototype.publish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`publish`, `publishCurveParentBoundary`, `assertCurveBoundary64`, `assertCurve64`, `assertCurve64Count`, `freezeCurveBoundary`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `publish` (src/geometry/curve/AutoMovieGeometryCurveParentContext.ts:105) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`publish`, `publishCurveParentBoundary`, `assertCurveBoundary64`, `assertCurve64`, `freezeCurveBoundary`) was read in full. Method: validates the boundary via `assertCurveBoundary64` (`64 * eps` orthonormality / `32 * eps` rational cache check), verifies unique declared owner region and bone, and deep-clones/freezes the boundary into an identity-authenticated publication token. Wrong owner, duplicate publish, or invalid boundary throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales', calls `publish` through the public class across scales `1e-2`, `1`, `1e2`, verifying deep freeze and duplicate-publish refusal.

- satisfied: true

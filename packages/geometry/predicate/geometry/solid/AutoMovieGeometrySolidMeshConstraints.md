# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.contains

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`contains`, `solidMeshConstraintsContains`, `solidMeshConstraintsImages`, `isOnSolidChartSegment`, `orientSolidChart`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`contains`, `solidMeshConstraintsContains`, `isOnSolidChartSegment`, `orientSolidChart`) was read in full. Method: tests exact collinear point-on-segment containment (`orientSolidChart` adaptive binary64 determinant filter `1e-135` with exact expansion fallback) across periodic cover shifts (`solidMeshConstraintsImages`), returning structured refusals on missing endpoints, non-finite coordinates, or nonpositive/non-finite periods.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts across scales `0.1`, `1`, `10` plus `NaN` point and `NaN` period refusals.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.images

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`images`, `solidMeshConstraintsImages`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `images` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:87) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`images`, `solidMeshConstraintsImages`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts for both open and periodic charts.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.key

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`key`, `solidMeshConstraintsKey`, `solidMeshConstraintsTurnKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `key` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:35) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`key`, `solidMeshConstraintsKey`, `solidMeshConstraintsTurnKey`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts checking reversal invariance.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.midpoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`midpoint`, `solidMeshConstraintsMidpoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `midpoint` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:70) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`midpoint`, `solidMeshConstraintsMidpoint`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.pairKey

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pairKey`, `solidMeshConstraintsPairKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pairKey` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:58) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pairKey`, `solidMeshConstraintsPairKey`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts checking symmetry.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.split

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`split`, `solidMeshConstraintsSplit`, `orientSolidChart`, `solidMeshConstraintsImages`, `MAX_PACKED_TURN_BOUND`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`split`, `solidMeshConstraintsSplit`, `orientSolidChart`, `MAX_PACKED_TURN_BOUND`) was read in full. Method: lexicographic `(x, y)` vertex sweep splitting T-junctions and collinear overlaps at existing vertices using exact `orientSolidChart` predicates and safe-integer packed edge keys (`MAX_PACKED_TURN_BOUND = 54_794_158` with string fallback), returning structured refusals for unshared proper crossings, invalid turns, or non-finite coordinates/periods.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts across scales `0.1`, `1`, `10` plus `NaN` period and `NaN` vertex refusals.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.turnKey

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`turnKey`, `solidMeshConstraintsTurnKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `turnKey` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:47) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`turnKey`, `solidMeshConstraintsTurnKey`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.test.ts checking reversal invariance.

- satisfied: true

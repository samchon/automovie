# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.contains

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `contains` holds 33 declarations (693 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:97 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `contains` holds 33 declarations (693 lines) and was not read in full. 11 of 33 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `1e-135` (src/internal/solid-chart-mesh/orientSolidChart.ts:81) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `contains` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshConstraintsContains.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:97 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.images

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`images`, `solidMeshConstraintsImages`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `images` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:87) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`images`, `solidMeshConstraintsImages`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `images` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshConstraintsImages.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:87 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.key

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`key`, `solidMeshConstraintsKey`, `solidMeshConstraintsTurnKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `key` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:35) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`key`, `solidMeshConstraintsKey`, `solidMeshConstraintsTurnKey`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `key` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:35 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.midpoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`midpoint`, `solidMeshConstraintsMidpoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `midpoint` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:70) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`midpoint`, `solidMeshConstraintsMidpoint`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `midpoint` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshConstraintsMidpoint.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:70 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.pairKey

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pairKey`, `solidMeshConstraintsPairKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pairKey` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:58) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pairKey`, `solidMeshConstraintsPairKey`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `pairKey` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:58 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.split

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `split` holds 36 declarations (1092 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:112 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `split` holds 36 declarations (1092 lines) and was not read in full. 11 of 36 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/solid-mesh/solidMeshConstraintsSplit.ts:139), `8` (src/internal/solid-mesh/solidMeshConstraintsSplit.ts:179), `54_794_158` (src/internal/solid-mesh/MAX_PACKED_TURN_BOUND.ts:5), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74) (19 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `split` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshConstraintsSplit.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:112 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts#AutoMovieGeometrySolidMeshConstraints.turnKey

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`turnKey`, `solidMeshConstraintsTurnKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `turnKey` (src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:47) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`turnKey`, `solidMeshConstraintsTurnKey`) was read in full. Method: canonical ordering of ids, overflow-safe midpoint and the three nearest periodic images of an edge at most one period long. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `turnKey` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/prepareSolidMeshTurnKey.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshConstraints.ts:47 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

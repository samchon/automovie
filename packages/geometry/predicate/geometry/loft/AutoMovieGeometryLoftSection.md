# src/geometry/loft/AutoMovieGeometryLoftSection.ts#AutoMovieGeometryLoftSection.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `jet` holds 375 declarations (7580 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jet` holds 375 declarations (7580 lines) and was not read in full. 21 of 375 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/loft/engineLoftSection/types/weight.ts:55), `30` (src/internal/loft/engineLoftSection/types/weight.ts:63), `60` (src/internal/loft/engineLoftSection/types/weight.ts:64), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20) (288 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `jet` (src/geometry/loft/AutoMovieGeometryLoftSectionSource.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftSection.ts:36 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftSection.ts#AutoMovieGeometryLoftSection.phase

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `phase` holds 323 declarations (5779 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `phase` holds 323 declarations (5779 lines) and was not read in full. 21 of 323 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/loft/engineLoftSectionBoundary/values.ts:54), `0.5` (src/internal/loft/engineLoftSection/types/weight.ts:55), `30` (src/internal/loft/engineLoftSection/types/weight.ts:63), `60` (src/internal/loft/engineLoftSection/types/weight.ts:64) (261 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `phase` (src/geometry/loft/AutoMovieGeometryLoftSectionSource.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftSection.ts:28 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftSection.ts#AutoMovieGeometryLoftSection.present

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`present`, `present`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `present` (src/geometry/loft/AutoMovieGeometryLoftSection.ts:18) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`present`, `present`) was read in full. Method: a presence test of the chain's declared sources. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `present` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftSection.ts:18 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftSection.ts#AutoMovieGeometryLoftSection.regular

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `regular` holds 9 declarations (132 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftSection.ts:23 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `regular` holds 9 declarations (132 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `regular` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftSection/regular.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftSection.ts:23 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

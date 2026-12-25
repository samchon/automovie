# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.describe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `describe` holds 13 declarations (490 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/motion/AutoMovieGeometryMotionKeys.ts:14 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `describe` holds 13 declarations (490 lines) and was not read in full. 1 of 13 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/motion-keys/chooseMotionKeys.ts:53), `4` (src/internal/motion-keys/chooseMotionKeys.ts:140). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `describe` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/motion/AutoMovieGeometryMotionKeys.ts:14 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

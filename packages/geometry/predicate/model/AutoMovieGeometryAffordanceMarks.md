# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.color

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`color`, `AFFORDANCE_MARK_COLORS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `color` (src/model/AutoMovieGeometryAffordanceMarks.ts:33) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Broken. The call closure (`color`, `AFFORDANCE_MARK_COLORS`) was read in full. The three colours (src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts:7) state no origin. Repair: name the palette they come from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `color` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/model/AutoMovieGeometryAffordanceMarks.ts:33 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `of` holds 128 declarations (1697 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/model/AutoMovieGeometryAffordanceMarks.ts:26 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `of` holds 128 declarations (1697 lines) and was not read in full. 13 of 128 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.2` (src/internal/affordance-marks/markAffordances.ts:21), `0x1a1a1a` (src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts:10), `0xe377c2` (src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts:11), `0x7f7f7f` (src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts:12) (182 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `of` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/affordance-marks/markAffordances.test.ts). Repair: add a test of src/model/AutoMovieGeometryAffordanceMarks.ts:26 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

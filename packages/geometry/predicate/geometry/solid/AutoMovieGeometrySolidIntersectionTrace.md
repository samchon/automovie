# src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts#AutoMovieGeometrySolidIntersectionTrace.atlas

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`atlas`, `solidIntersectionTraceAtlas`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `atlas` (src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:59) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`atlas`, `solidIntersectionTraceAtlas`) was read in full. Method: an adapter from one surface to a one-face atlas. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `atlas` (src/geometry/solid/AutoMovieGeometrySolidMerge.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:59 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts#AutoMovieGeometrySolidIntersectionTrace.beyond

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `beyond` holds 4 declarations (74 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:45 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `beyond` holds 4 declarations (74 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `beyond` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:45 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts#AutoMovieGeometrySolidIntersectionTrace.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 199 declarations (4486 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:29 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 199 declarations (4486 lines) and was not read in full. 15 of 199 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/solid-trace/solidIntersectionTraceCreate.ts:71), `8` (src/internal/solid-trace/solidIntersectionTraceCreate.ts:80), `10` (src/internal/solid-trace/solidIntersectionTraceCreate.ts:342), `0.25` (src/internal/solid-trace/solidIntersectionWalkCreate.ts:303) (229 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-trace/solidIntersectionTraceCreate.test.ts, src/internal/solid-trace/solidTraceD1Parity.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidIntersectionTrace.ts:29 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

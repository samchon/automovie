# src/geometry/construction/AutoMovieGeometryConstructionWidths.ts#AutoMovieGeometryConstructionWidths.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 162 declarations (2562 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionWidths.ts:77 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 162 declarations (2562 lines) and was not read in full. 16 of 162 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/solid-construction/createConstructionWidthsLaw.ts:45), `1e-9` (src/internal/solid-construction/readSolidFoldContactChords.ts:119), `1e-4` (src/internal/solid-construction/readSolidFoldContactChords.ts:158), `6` (src/internal/solid-construction/readSolidFoldContactChords.ts:159) (216 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstruction.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionWidths.ts:77 and name it here.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionWidths.ts#AutoMovieGeometryConstructionWidths.traced

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`traced`, `tracedConstructionWidths`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `traced` (src/geometry/construction/AutoMovieGeometryConstructionWidths.ts:52) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`traced`, `tracedConstructionWidths`) was read in full. Method: a test of the declared width law's type. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `traced` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionWidths.ts:52 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

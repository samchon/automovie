# src/geometry/construction/AutoMovieGeometryConstructionSkin.ts#AutoMovieGeometryConstructionSkin.close

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `close` holds 33 declarations (468 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSkin.ts:28 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `close` holds 33 declarations (468 lines) and was not read in full. 1 of 33 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `close` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionSkin.ts:28 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionSkin.ts#AutoMovieGeometryConstructionSkin.mesh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mesh`, `meshConstructionSkin`, `CONSTRUCTION_VIEWS_SCALE`, `SCALE`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mesh` (src/geometry/construction/AutoMovieGeometryConstructionSkin.ts:43) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mesh`, `meshConstructionSkin`, `CONSTRUCTION_VIEWS_SCALE`, `SCALE`) was read in full. Method: unit conversion by the declared millimetres per metre. Its numerals above 3 are those of that definition: `1000` (src/internal/solid-construction/CONSTRUCTION_VIEWS_SCALE.ts:1).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `mesh` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-skin/meshConstructionSkin.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionSkin.ts:43 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

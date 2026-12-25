# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `frame` holds 260 declarations (4942 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `frame` holds 260 declarations (4942 lines) and was not read in full. 19 of 260 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/solid-construction/CONSTRUCTION_VIEWS_SCALE.ts:1), `1e-9` (src/internal/surface-frame/engineViewAxis/jointed.ts:34), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50) (237 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `frame` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionViews.ts:60 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.parameter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`parameter`, `parameterConstructionViews`, `pointConstructionViews`, `vectorConstructionViews`, `CONSTRUCTION_VIEWS_SCALE`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `parameter` (src/geometry/construction/AutoMovieGeometryConstructionViews.ts:73) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`parameter`, `parameterConstructionViews`, `pointConstructionViews`, `vectorConstructionViews`, `CONSTRUCTION_VIEWS_SCALE`) was read in full. Method: copying components, lengths scaled by 1000 millimetres per metre (a unit definition). Its numerals above 3 are those of that definition: `1000` (src/internal/solid-construction/CONSTRUCTION_VIEWS_SCALE.ts:1).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `parameter` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionViews.ts:73 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.part

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `part` holds 267 declarations (5106 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `part` holds 267 declarations (5106 lines) and was not read in full. 19 of 267 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/solid-construction/CONSTRUCTION_VIEWS_SCALE.ts:1), `1e-9` (src/internal/surface-frame/engineViewAxis/jointed.ts:34), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50) (237 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `part` through the public namespace. Only the declarations it forwards to are named in tests (src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts, src/internal/solid-construction/partConstructionViews.test.ts, src/internal/solid-construction/realizeConstructionProfile.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionViews.ts:44 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `pointConstructionViews`, `CONSTRUCTION_VIEWS_SCALE`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/construction/AutoMovieGeometryConstructionViews.ts:87) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `pointConstructionViews`, `CONSTRUCTION_VIEWS_SCALE`) was read in full. Method: copying components, lengths scaled by 1000 millimetres per metre (a unit definition). Its numerals above 3 are those of that definition: `1000` (src/internal/solid-construction/CONSTRUCTION_VIEWS_SCALE.ts:1).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `point` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionViews.ts:87 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.vector

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`vector`, `vectorConstructionViews`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `vector` (src/geometry/construction/AutoMovieGeometryConstructionViews.ts:99) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`vector`, `vectorConstructionViews`) was read in full. Method: copying components, lengths scaled by 1000 millimetres per metre (a unit definition). It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `vector` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionViews.ts:99 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

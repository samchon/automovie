# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `frame` holds 260 declarations (4942 lines) and was not read in full. `AutoMovieGeometryConstructionRelativeTolerance` now states its dimensionless relative admission fraction without subject-specific rationale, but the remaining call closure was not read in full. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionViews.ts:60 and record the finding.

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

The declaration selects the parameter. A phase keeps its kind. An arc sets `lean` only for a station rail. An angle converts its centre using the unit definition of 1000 millimetres per metre and copies the dimensionless normal and reference directions unchanged. None of these conversions has an iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public angle case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/construction/AutoMovieGeometryConstructionPublic.test.ts#L29-L37) checks the kind, converted centre and normal. Check the reference direction, phase and both arc rail choices through `parameter` on differently oriented inputs.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.part

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `part` holds 267 declarations (5106 lines) and was not read in full. `AutoMovieGeometryConstructionRelativeTolerance` now states its dimensionless relative admission fraction without subject-specific rationale, but the remaining call closure was not read in full. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionViews.ts:44 and record the finding.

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

The [public point case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/construction/AutoMovieGeometryConstructionPublic.test.ts#L20-L24) checks that `[0.25, -1.5, 3]` metres becomes `[250, -1500, 3000]` millimetres. Repeat with unrelated positions and axis orders, including a product outside the representable range.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionViews.ts#AutoMovieGeometryConstructionViews.vector

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller supplies a direction in the construction frame. Only its three components determine the returned tuple.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[The direction copy](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/construction/AutoMovieGeometryConstructionViews.ts#L91-L101) places the dimensionless x, y and z components in a new tuple in that order. It applies no scale, normalization, tolerance or length check.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public vector case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/construction/AutoMovieGeometryConstructionPublic.test.ts#L25-L28) checks that `[0, -2, 0.5]` retains its magnitude and component order. It covers one direction. Check independent orientations and magnitudes through `vector`, including a nonzero x component.

- satisfied: false

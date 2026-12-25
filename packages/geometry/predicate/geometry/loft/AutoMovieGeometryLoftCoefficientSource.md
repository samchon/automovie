# src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts#AutoMovieGeometryLoftCoefficientSource.controls

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `controls` holds 74 declarations (898 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `controls` holds 74 declarations (898 lines) and was not read in full. 4 of 74 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `0x3e400000` (src/internal/binary64/binary64Operations/asinBinary64.ts:40), `0x3fe00000` (src/internal/binary64/binary64Operations/asinBinary64.ts:41), `0.5` (src/internal/binary64/binary64Operations/asinBinary64.ts:43) (93 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `controls` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftCoefficientSource/controls.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts:31 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts#AutoMovieGeometryLoftCoefficientSource.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `prepare` holds 35 declarations (570 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 35 declarations (570 lines) and was not read in full. 2 of 35 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/loft/loftSeamSpline/readLoftSeamCurvatures.ts:32), `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `0x3e400000` (src/internal/binary64/binary64Operations/asinBinary64.ts:40), `0x3fe00000` (src/internal/binary64/binary64Operations/asinBinary64.ts:41) (21 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepare` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftCoefficientSource/prepare.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts:20 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts#AutoMovieGeometryLoftCoefficientSource.weights

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`weights`, `weights`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `weights` (src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts:39) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`weights`, `weights`) was read in full. Method: the chain rule over stored weights; a derivative at a pole throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `weights` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftCoefficientSource/weights.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts:39 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

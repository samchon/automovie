# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.IFactory.construct

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`construct` (src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts:43) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `construct` (src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts:43) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `construct` (src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts:43) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.generate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `generate` holds 22 declarations (748 lines) and was not read in full. The call path reaches `publishCurveParentBoundary` (src/internal/curve/publishCurveParentBoundary.ts:11), which refuses with a message about an anatomical connection. 1 more declarations on the path carry such knowledge, among them `bindCurveParentBoundary`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `generate` holds 22 declarations (748 lines) and was not read in full. 0 of 22 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/curve/prepareCurveParentContext.ts:37), `4` (src/internal/curve/prepareCurveParentContext.ts:74), `8` (src/internal/curve/prepareCurveParentContext.ts:74), `12` (src/internal/curve/prepareCurveParentContext.ts:82) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `generate` (src/geometry/curve/AutoMovieGeometryCurve.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts:17 and name it here.

- satisfied: false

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

The call closure (`generate`, `AutoMovieGeometryCurveParentContext`, `prepareCurveParentContext`, `publishCurveParentBoundary`, `bindCurveParentBoundary`, `assertCurveBoundary64`, `assertCurve64`, `freezeCurveBoundary`, `AutoMovieGeometryMatrix4.multiply`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `generate` (src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts:17) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`generate`, `prepareCurveParentContext`, `publishCurveParentBoundary`, `bindCurveParentBoundary`) was read in full. Method: Kahn topological scheduling of regional curve factories over a directed boundary DAG (`generate.ts`), resolving parent-first rigid 4x4 frames (`prepareCurveParentContext.ts`, column-major offsets `4`, `8`, `12` and `64 * eps` orthonormality / positive determinant check) and authenticating published frozen boundaries. Throws on duplicate/missing factories, invalid/reflected/`NaN` frames, cyclic dependencies, or unfulfilled boundary publications.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts, 'resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales' (and `AutoMovieGeometryCurve.test.ts`), calls `generate` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies thrown refusal on cyclic dependencies and invalid frames.

- satisfied: true

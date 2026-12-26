# src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts#AutoMovieGeometrySolidTraceSolve.advance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`advance`, `solidTraceSolveAdvance`, `solidTraceSolveSolve`, `solidTraceSolveSolveOn`, `hypotBinary64`, `recordSolidTraceFailure`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `advance` (src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:286) is decided solely by its supplied surfaces, parameter law, starting point, target and tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`advance`, `solidTraceSolveAdvance`, `solidTraceSolveSolve`, `solidTraceSolveSolveOn`, `hypotBinary64`, `recordSolidTraceFailure`) was read in full. Method: second-order Taylor predictor with damped Newton corrector and adaptive step halving/recovery (`1024`-candidate product work cap, `SOLID_TRACE_SOLVE_HALVINGS` consecutive halving cap, predictor acceptance allowance `0.25 * length + 10 * tolerance`, step-doubling recovery at `allowance / 8`). Non-finite inputs, stalled steps or exceeded budgets return `null` with optional observation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across unrelated scales (`0.5`, `2.5`) and rotated 3D cylinder frames, plus refusal (`null`) on `NaN` target.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts#AutoMovieGeometrySolidTraceSolve.shifted

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shifted`, `solidTraceSolveShifted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shifted` (src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:316) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shifted`, `solidTraceSolveShifted`) was read in full. Method: addition of the given turns. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across scales and axes for zero-shift reference identity and whole-turn phase/parameter shifts.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts#AutoMovieGeometrySolidTraceSolve.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solve`, `solidTraceSolveSolve`, `solidTraceSolveSolveOn`, `solidTraceSolvePoint`, `solidTraceSolveJacobian`, `preparePivotGate`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `solve` (src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:237) is decided solely by its supplied surfaces, parameter law, initial guess, face index and tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solve`, `solidTraceSolveSolve`, `solidTraceSolveSolveOn`, `solidTraceSolvePoint`, `solidTraceSolveJacobian`, `preparePivotGate`, `hypotBinary64`) was read in full. Method: damped 4x4 Newton-Raphson with partial-pivot Gaussian elimination (`SOLID_TRACE_SOLVE_STEPS = 40`, up to `20` backtracking line-search halvings, `SOLID_TRACE_SOLVE_SWITCHES = 4` host-face crossings, polish step, and implicit-function-theorem first/second parameter rates). Non-finite/negative tolerance, singular Jacobian, stalled search or exhausted crossing budget return `null` and populate `observation.failure` when provided.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidTrace.test.ts` across unrelated scales (`0.5`, `2.5`) and rotated 3D axes, plus refusals (`null` and recorded `observation.failure`) on `NaN` tolerance and `NaN` parameter.

- satisfied: true

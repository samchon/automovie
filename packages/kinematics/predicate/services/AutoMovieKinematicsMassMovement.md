# src/services/AutoMovieKinematicsMassMovement.ts#AutoMovieKinematicsMassMovement.move

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the phases, contacts, masses and wishes that the declaration and the rigs give. The call path has 495 declarations in 232 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 21 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/solveMassLean.ts:47`, `packages/kinematics/src/internal/mass-movement/solveMassLean.ts:342`, `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:155`, `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:157`, `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:159`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/mass-movement/moveCommonMasses.ts:47-189`): validates positive mass and non-empty phase duration per group, isolating invalid groups with `range`/`reference` findings while laying all remaining groups in deterministic bearer-first order, uses closed-form exponential or key-based cubics without output-frame-rate sampling, and reports end-of-flight misses and unknown axles via `answerWith`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsMassMovement.test.ts` (30 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMassMovement.test.ts` (30 cases). Since CI commit d7d2963f66, 6 files of the call path, such as `packages/kinematics/src/internal/mass-movement/measureFlatSupport.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

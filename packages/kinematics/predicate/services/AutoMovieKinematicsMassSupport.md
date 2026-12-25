# src/services/AutoMovieKinematicsMassSupport.ts#AutoMovieKinematicsMassSupport.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the masses of a motion, its contacts with their friction and limits, and the asked force. The call path has 338 declarations in 156 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 19 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:155`, `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:157`, `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:159`, `packages/geometry/src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:266`, `packages/geometry/src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:60`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/mass-movement/measureBoundedSupport.test.ts` (5 cases), `packages/kinematics/src/internal/mass-movement/prepareReserveReader.test.ts` (14 cases), `packages/kinematics/src/services/AutoMovieKinematicsMassMovement.test.ts` (30 cases), `packages/kinematics/src/services/AutoMovieKinematicsMassSupport.test.ts` (22 cases). Since CI commit d7d2963f66, 6 files of the call path, such as `packages/kinematics/src/internal/mass-movement/measureFlatSupport.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

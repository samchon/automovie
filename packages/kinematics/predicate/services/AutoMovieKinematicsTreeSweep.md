# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.sweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the link tree and joint axes of a rig, a pose and its speeds. The call path has 80 declarations in 51 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: the forward kinematic, Jacobian and backward mass sweeps of Pinocchio, cited at each code. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/frame-reading/placeFrames.test.ts` (9 cases), `packages/kinematics/src/internal/frame-reading/placeProjected.test.ts` (4 cases), `packages/kinematics/src/internal/mass-movement/collectPhaseLinks.test.ts` (2 cases), `packages/kinematics/src/internal/mass-movement/preparePhaseContacts.test.ts` (2 cases) and 14 more files. They vary five unlike rigs, swings up to 178 degrees and which links are read. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

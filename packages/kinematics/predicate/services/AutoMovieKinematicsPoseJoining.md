# src/services/AutoMovieKinematicsPoseJoining.ts#AutoMovieKinematicsPoseJoining.join

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the solved knots with values and rates and the base movement. The call path has 180 declarations in 98 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: one cubic Hermite piece between each two knots, with corrections as displacement curves (Lee and Shin 1999; Klampt), each cited. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsPoseJoining.test.ts` (14 cases). They vary three unlike rigs, turning roots, held bodies and poses at one second. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

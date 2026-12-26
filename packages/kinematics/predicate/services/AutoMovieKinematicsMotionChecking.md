# src/services/AutoMovieKinematicsMotionChecking.ts#AutoMovieKinematicsMotionChecking.check

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the arrays of a written motion and its rigs. The call path has 37 declarations in 21 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: tests every index, array length, time order, holder order and unit quaternion of the written motion (animgraph, cited); its bounds are the unit tolerance of the rigid transform contract and stated rounding shares. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionChecking.test.ts` (11 cases). They vary two unlike rigs, loose matter and every kind of fault, each found at its place. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

# src/services/AutoMovieKinematicsClipFitting.ts#AutoMovieKinematicsClipFitting.fit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the recording and its map (declaration), the rig that receives it and the compared pose. The call path has 529 declarations in 318 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: one place per contact span as the least-squares constant (clip-fitting/fitContactPlaces.ts), joint angles by closed formulas (transferAttitudes.ts) with the branch chosen over the whole recording (chooseAngleBranches.ts), and keys kept until the cubics hold within half the declared tolerance (keyClipPoses.ts, reduceClipKeys.ts), with the rule of each step at its code; where no tolerance of time above 0 is stated it takes the documented default (staged-answers/ASSUMED_TOLERANCE.ts) and says so (settleClipFit.ts:46). The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsClipFitting.test.ts` (31 cases). They vary the rigs (excavator, two legs, four legs, chains of other link counts), body size, joint axes, mirrored recording axes and leg proportions; a jump, a missing name and an unreached touch are told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

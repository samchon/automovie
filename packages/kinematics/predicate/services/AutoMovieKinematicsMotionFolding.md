# src/services/AutoMovieKinematicsMotionFolding.ts#AutoMovieKinematicsMotionFolding.fold

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the base curves and the corrections of one movement. The call path has 98 declarations in 30 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The constant-attitude quaternion re-normalization threshold (`1e-6`, dimensionless unit-norm drift) and degenerate zero-norm guard (`1e-12`, ~4,000 binary64 ULPs) in `packages/kinematics/src/internal/least-work/foldMotion.ts` state their origin, unit, and scale where written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/least-work/foldMotion.ts:25-190`): operates on curve knots without output-frame-rate sampling, prunes only roots and coordinates absent from `demand` (`readOf`, `foldBody:102,120`) while keeping every demanded curve exact (`foldCurve` merges only equal cubics), and rejects overlapping corrections or mismatched holder frames with explicit `conflict` findings (`findFault`). Covered by `packages/kinematics/src/services/AutoMovieKinematicsMotionFolding.test.ts` (7 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionFolding.test.ts` (7 cases), `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). They vary three unlike rigs, overlapping and opposite corrections; frames that conflict are refused. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

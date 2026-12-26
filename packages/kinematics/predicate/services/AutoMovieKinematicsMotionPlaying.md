# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curves, placements and events of a written motion and the asked second and side. The call path has 291 declarations in 143 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: finds the piece by one binary search over a shared time array (Cocos, ozz), evaluates its polynomial and composes transforms along the links (Pinocchio, Drake), each cited. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/motion-measuring/prepareFramePlayer.test.ts` (1 cases), `packages/kinematics/src/internal/target-solving/solidsAt.test.ts` (1 cases), `packages/kinematics/src/services/AutoMovieKinematicsFramePlaying.test.ts` (14 cases), `packages/kinematics/src/services/AutoMovieKinematicsHolderReading.test.ts` (10 cases) and 5 more files. Since CI commit d7d2963f66, its test file changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.whole

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curves, placements and events of a written motion and the asked second and side. The call path has 121 declarations in 53 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: appends the follower links of each rig behind its own links, so every number of the motion keeps its meaning. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionWritingDraft.test.ts` (2 cases). Verifies `whole` returns the same motion when no links were pruned and restores pruned massless follower links from leaders across scales (`0.1`, `15`) and non-identity rotations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.state

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the curves, placements and events of a written motion and the asked second and side. The call path has 293 declarations in 146 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: reads the player at one second and writes places, rates, holders and relation numbers into a state. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/piece-joining/beginsApart.test.ts` (5 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionPlaying.test.ts` (18 cases). They vary four unlike rigs carrying each other, both sides of a jump and seconds outside the motion. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

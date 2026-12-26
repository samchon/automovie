# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a coordinate of a rig and the tolerance of the staging. The call path has 3 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: returns the channel's declared `tolerance` if present, else the staging's `distance`, `angle`, or `time` tolerance matching the coordinate unit, and for a unitless channel with a finite range `[least, most]` and no stated tolerance applies the documented dimensionless full-scale share `DEFAULT_CHANNEL_SHARE = 1 / 1000` (0.1% of `most - least`, scaling linearly with the range, `0` when unbounded) in `packages/kinematics/src/internal/least-work/coordinateTolerance.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsCoordinateTolerance.test.ts` (3 cases). They vary three unlike rigs with turns, slides and channels, and the range without a bound. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.allowance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a coordinate of a rig and the tolerance of the staging. The call path has 9 declarations in 6 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Every angle may pass its range by the fixed 0.001 rad (packages/kinematics/src/internal/least-work/coordinateAllowance.ts:10), whatever angle tolerance the staging declares. Repair: derive it from the declared angle tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsCoordinateTolerance.test.ts` (3 cases). They vary three unlike rigs and turns, slides and channels. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

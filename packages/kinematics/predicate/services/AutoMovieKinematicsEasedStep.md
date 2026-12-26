# src/services/AutoMovieKinematicsEasedStep.ts#AutoMovieKinematicsEasedStep.shape

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the share at which the step peaks or the product that it has to give. The call path has 23 declarations in 15 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The minimum squared-jerk piecewise cubic step and its 1D bracketed peak minimization (`easedStep.ts`) cite Flash & Hogan (1985) and Brent (1973), and the monotone bisection root search (`easedShare.ts`) cites Burden & Faires (2011) via `@reference`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing between calls, its results and findings follow the order of its inputs, and what it cannot use is told as a finding or refusal, as its own tests named in the promise section show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/joint-keeping/stopBehind.test.ts` (4 cases), `packages/kinematics/src/internal/target-solving/earliestShare.test.ts` (4 cases), `packages/kinematics/src/services/AutoMovieKinematicsBaseLaying.test.ts` (24 cases), `packages/kinematics/src/services/AutoMovieKinematicsEasedStep.test.ts` (7 cases). It reads no rig; the cases vary the peak share and its mirror, and the refusal of a product of 3 and more is shown with its reason. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

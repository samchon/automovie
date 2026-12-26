# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.check

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the timed staging with its rigs (declaration and rig), the laid movement and the statement tolerances. The call path has 2358 declarations in 1419 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The 60 cells per second belong to the public `ICells` comparison grid. In `internal/least-work/searchFaults.ts`, the held-contact check runs before projection onto that grid. `heldSlip.ts` uses a half-radius ball and a bounding box to discard distances that cannot exceed tolerance. It compares the remaining fixed positions across cuts, keeping the two most distant positions of the same contact. The 30 Hz observations in other paths still require separate review.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/solveActiveProjection.ts:313`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`searchFaults.test.ts` separates held positions from tracking and unmatched pairs. In the split-span case, the two extremes are 1.2 tolerance units apart although each is less than one unit from the most displaced third position. A direct comparison against all pairs agreed on 500 deterministic 3D inputs. The scoring tests retain a measured peak at both adjoining cell borders and preserve interval endpoints within one binary64 spacing of the grid. They do not establish least work for the entire service.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `followTie` (packages/kinematics/src/internal/stated-ties/followTie.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsBaseChecking.test.ts` (49 cases), `packages/kinematics/src/services/AutoMovieKinematicsWorkSharing.test.ts` (8 cases). Since CI commit d7d2963f66, 20 files of the call path, such as `packages/kinematics/src/internal/least-work/chooseSpans.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

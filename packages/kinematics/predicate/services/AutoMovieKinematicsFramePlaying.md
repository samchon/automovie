# src/services/AutoMovieKinematicsFramePlaying.ts#AutoMovieKinematicsFramePlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the frames that are asked (declaration), the rigs and the curves of the motion. The call path has 793 declarations in 461 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Every frame rule cites its published method via `@reference`: rigid SE(3) transport (`frame-reading/placeCarried.ts`, `placeAligned.ts` in `2c5dbc15ba`), weighted translation/rotation averaging, aiming, projection, center-of-mass, nearest rotation, and ray-surface BVH (`packages/geometry/src/internal/frame-rule/{placeBetween,placeAimed,placeProjected,placeMass}.ts`, `rotation/nearestRotation.ts`, `surface-line/prepareSurfaceLine.ts` in `a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The prepared playback reader runs searches and an iteration at each read: lines are cast onto surfaces (packages/geometry castRayHierarchy through holdLines) and rotations are projected by Jacobi sweeps (packages/geometry/src/internal/rotation/nearestRotation.ts). Repair: prepare these once, or move them out of the reader.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsFramePlaying.test.ts` (14 cases). They vary six unlike rigs of other sizes, tilted frames, a cut cloth and seconds in any order; an unknown site and an unanswerable frame are told. Call path and tests are unchanged since d7d2963f66 at 89e1166bbc; its unit (engine) kinematics run passed 1,801 of 1,802, the one failure being an internal test of reportPairs.

- satisfied: true

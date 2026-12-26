# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.delay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the resolved frames (declaration) and the placed links of the bodies (motion). The call path has 4 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: reads a delayed frame at the asked second less its delay, and never before the last of its bodies began. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsFrameReading.test.ts` (3 cases). Verifies `delay` across multiple time scales (`0.05`, `1`, `50`), body start times, waiting-before-arrival clamping, and non-delayed pass-through; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the resolved frames (declaration) and the placed links of the bodies (motion). The call path has 506 declarations in 274 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Every frame rule cites its published method via `@reference`: rigid SE(3) transport (`frame-reading/placeCarried.ts`, `placeAligned.ts` in `2c5dbc15ba`), weighted translation/rotation averaging, aiming, projection, center-of-mass, nearest rotation, and ray-surface BVH (`packages/geometry/src/internal/frame-rule/{placeBetween,placeAimed,placeProjected,placeMass}.ts`, `rotation/nearestRotation.ts`, `surface-line/prepareSurfaceLine.ts` in `a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/frame-reading/placeFrames.ts:14-56`, `placeFrame.ts:28-192`, `placeProjected.ts:20-42`): deduplicates identical frame objects only within a single call, canonicalizes quaternion signs for deterministic bit equality, tags every missing body/link/kept/loose/mass frame with a `missing` error at `["frames", index, ...]`, and forwards every geometric assumption or absent projection-body notice as a warning. Covered by `packages/kinematics/src/services/AutoMovieKinematicsFrameReading.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsFrameReading.test.ts` (3 cases), `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (3 cases). Exercises `between`, `offset`, `aligned`, `aimed`, `carried`, `mass`, `held`, and `projected` frames across unrelated rigs (`person`, `horse`, `excavator`, custom slab/carrier), scales (`0.01`, `1`, `100`), and non-identity orientations; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

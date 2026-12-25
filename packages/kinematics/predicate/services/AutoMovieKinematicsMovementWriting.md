# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.write

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, its loose runs and the starts and rigs of the staging. The call path has 1389 declarations in 777 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Writes finished or draft movement layers together with loose runs and starts. Every internal numerical tolerance and limit in the call path states its origin, unit, and scale (`packages/physics/src/internal/loose-simulation/readDampingRatio.ts` `CRITICAL_BAND = 1e-12` documented in `f1ffbf62bd`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

A loose part that nobody has run is written rigid through stiffLoose (packages/kinematics/src/internal/loose-running/stiffLoose.ts) without a finding. Repair: report each stiffened part.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts` (1 case). Verifies `write` (both named and draft) across unrelated rigs (`person`, `excavator`, scaled/rotated custom tie rigs at `0.1` and `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.stand

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, its loose runs and the starts and rigs of the staging. The call path has 90 declarations in 40 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Places start frames through `placeFrames`, whose frame rules all cite their published methods via `@reference` (`frame-reading/{placeCarried,placeAligned,listLines}.ts` in `2c5dbc15ba`, and `packages/geometry/src/internal/frame-rule/{placeBetween,placeAimed,placeProjected,placeMass}.ts`, `surface-line/prepareSurfaceLine.ts` in `a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts` (1 case). Verifies `stand` and `measureStruts` across unrelated rigs (`person`, `excavator`, and rotated overstretched tie rigs at scales `0.1` and `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.measureStruts

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, its loose runs and the starts and rigs of the staging. The call path has 1396 declarations in 783 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Measures tie/strut lengths across non-simulated intervals at staging moments and curve bends. Every internal numerical tolerance and limit in the call path states its origin, unit, and scale (`packages/physics/src/internal/loose-simulation/readDampingRatio.ts` `CRITICAL_BAND = 1e-12` documented in `f1ffbf62bd`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/piece-joining/measureStruts.ts:39-119`): skips non-tie/stretchable influences and intervals already held by loose simulation (`isLed`), evaluates only at staging moments and curve bends (`secondsWithin`, no output-frame-rate sampling), and reports every missing body lifetime, missing length curve, failed frame placement, or over-length tie per statement via `placeFinding`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts` (1 case). Verifies `stand` and `measureStruts` across unrelated rigs (`person`, `excavator`, and rotated overstretched tie rigs at scales `0.1` and `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

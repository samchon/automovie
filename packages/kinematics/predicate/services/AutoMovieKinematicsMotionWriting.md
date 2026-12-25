# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, the schedule of the declaration and the rigs. The call path has 962 declarations in 548 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Held placements and surface frames are computed through frame rules that all cite their published methods via `@reference` (`frame-reading/{placeCarried,placeAligned,listLines}.ts` in `2c5dbc15ba`, and `packages/geometry/src/internal/frame-rule/{placeBetween,placeAimed,placeProjected,placeMass}.ts`, `surface-line/prepareSurfaceLine.ts` in `a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/staged-motion/{writeStagedMotion,writeCurves,admitWriting,coverBody,writeEvents,checkSeams}.ts`): stateless per-call serialization using call-local `CurveList`/`InstantList` deduplication with zero output-frame-rate sampling; isolates every fault (invalid interval or body index in `admitWriting`, gaps/overlaps/missing curves/holder mismatches per body in `coverBody`, non-impact/out-of-range events in `writeEvents`, and unexplained value/rate jumps per body in `checkSeams`) and forwards all `MotionChecking.check` and `turnFrames` findings via `answerWith`. Covered by `AutoMovieKinematicsMotionWriting.test.ts` and `AutoMovieKinematicsMotionWriting.parted.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsHolderReading.test.ts` (10 cases), `packages/kinematics/src/services/AutoMovieKinematicsLoadReading.stance.test.ts` (3 cases), `packages/kinematics/src/services/AutoMovieKinematicsLoadReading.test.ts` (2 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionPlaying.test.ts` (18 cases) and 4 more files. Since CI commit d7d2963f66, 4 files of the call path, such as `packages/kinematics/src/internal/staged-motion/checkSeams.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.draft

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, the schedule of the declaration and the rigs. The call path has 241 declarations in 126 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: writes curves, placements, relations and seconds from the movement, stores equal curves once and tests nothing. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionWritingDraft.test.ts` (2 cases). Verifies `draft` produces curves, placements, intervals, and sampled body poses matching `write` across unrelated stagings (`person`, `excavator`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

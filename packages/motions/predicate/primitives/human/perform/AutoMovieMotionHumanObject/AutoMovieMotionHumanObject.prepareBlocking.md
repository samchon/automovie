# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareBlocking

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a reader for the first obstacle blocking a straight floor stretch of a body's needed breadth and height, or null; the Motion compiler certificate service performs the clearance test.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/motion-compiler/certificate/prepareObstacleBlocking.ts#prepareObstacleBlocking`, which builds obstacle entries and judgments through `src/internal/object-obstacles/prepareHumanObstacleEntry.ts#prepareHumanObstacleEntry` and `prepareHumanObstacleJudgment.ts#prepareHumanObstacleJudgment`, then computes the nearest block when the returned reader is called. The primitive itself calculates nothing; the obstacle clearance computation lives in the compiler certificate service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanObject.prepareBlocking` keeps its promise: Motion primitive. It returns a reader for the first obstacle blocking a straight floor stretch of a body's needed breadth and height, or null; the Motion compiler certificate service performs the clearance test. The namespace SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-swing-*) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

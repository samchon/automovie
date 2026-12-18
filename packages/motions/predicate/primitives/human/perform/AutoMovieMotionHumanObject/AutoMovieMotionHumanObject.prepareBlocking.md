# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareBlocking

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a reader for the first obstacle blocking a straight floor stretch of a body's needed breadth and height, or null; the Motion compiler certificate service performs the clearance test.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/motion-compiler/certificate/prepareObstacleBlocking.ts#prepareObstacleBlocking`, which builds obstacle entries and judgments through `src/internal/object-obstacles/prepareHumanObstacleEntry.ts#prepareHumanObstacleEntry` and `prepareHumanObstacleJudgment.ts#prepareHumanObstacleJudgment`, then computes the nearest block when the returned reader is called. The primitive itself calculates nothing; the obstacle clearance computation lives in the compiler certificate service.

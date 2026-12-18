# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.toward

## @evidence ../../../../../../src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.toward

Motion primitive. It declares walking to a root frame between two instants and standing there. It hands its props unchanged to `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel`, which tags them `travel`. The frame is never inspected here; the motion compiler routes the steps to it in `packages/motions/src/internal/base/baseTravel.ts#baseTravel`, from the returned `IAutoMovieMotionHumanPartTravel`. Given a context it forwards both arguments to the travel overload, returning the baseTravel preparation result with its findings.

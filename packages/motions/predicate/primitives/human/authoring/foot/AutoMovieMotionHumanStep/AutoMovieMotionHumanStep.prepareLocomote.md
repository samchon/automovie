# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.prepareLocomote

## @evidence ../../../../../../src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.prepareLocomote

Motion primitive. It pairs a locomotion without a window with the clock it fills: instants `start` and `end`, and one fixed `travel` phase. It calls `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote` to build the operation and `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureLocomote` to name it as the phase's length. Both only build declarations; the motion compiler decides how long the travel lasts in `packages/motions/src/internal/motion-compiler/timing/timeHumanLocomotion.ts#timeHumanLocomotion`. It returns an `IAutoMovieMotionHumanTimedOperation` of `IAutoMovieMotionHumanPartStepLocomote`.

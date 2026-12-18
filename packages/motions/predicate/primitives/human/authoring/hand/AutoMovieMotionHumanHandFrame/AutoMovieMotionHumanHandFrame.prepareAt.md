# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt

## @evidence ../../../../../../src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt

Motion primitive. `prepareAt` returns a reader from a performance second to an `IAutoMovieMotionHumanHand.IFrame`. It forwards its arguments to the motion compiler's `packages/motions/src/internal/motion-compiler/hand-frame/prepareHumanHandFrameAt.ts#prepareHumanHandFrameAt`, which binds the performer and the surface's required bones once and reads the frame from the displayed bones. The primitive computes nothing.

The `displayed` plan from `src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` fixes the subject and hand site. This convenience call binds the performance immediately. Only the returned reader samples film time.

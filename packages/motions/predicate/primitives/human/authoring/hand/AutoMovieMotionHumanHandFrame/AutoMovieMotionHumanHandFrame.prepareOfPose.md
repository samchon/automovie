# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose

## @evidence ../../../../../../src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose

Motion primitive. `prepareOfPose` returns a reader from a pose to a hand surface frame. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose.ts#prepareHumanHandFrameOfPose`, which binds the surface, poses the required bones and reads the frame. The primitive computes nothing.

The `posed` query of `src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` selects the hand surface before it receives the rig. This call binds the body immediately. The resulting reader accepts each pose.

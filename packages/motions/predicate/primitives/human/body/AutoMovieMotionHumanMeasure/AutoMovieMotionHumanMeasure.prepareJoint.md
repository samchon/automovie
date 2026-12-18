# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint

## @evidence ../../../../../src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint

Motion primitive. `prepareJoint` returns a reader from a posture's root and attitude to a world point. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/prepareMeasureHumanJoint.ts#prepareMeasureHumanJoint`, which binds the bone's rest point, hips by default, and places it by the posture's root and heading on each read. The primitive computes nothing.

`src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` selects the `joint` query by bone. The SDK call binds the body's rest point immediately. The resulting reader still needs a posture to place it.

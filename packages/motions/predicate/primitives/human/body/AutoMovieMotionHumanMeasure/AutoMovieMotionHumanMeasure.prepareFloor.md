# src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor

## @evidence ../../../../../src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor

Motion primitive. `prepareFloor` returns a reader from the entered feet to a floor height in metres. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/prepareMeasureHumanFloor.ts#prepareMeasureHumanFloor`, which binds the ankle height and takes it from the lower entered ankle on each read. The primitive computes nothing.

`src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` takes no fixed operands for `floor`. This call binds the body immediately. Only the foot positions vary when reading the height.

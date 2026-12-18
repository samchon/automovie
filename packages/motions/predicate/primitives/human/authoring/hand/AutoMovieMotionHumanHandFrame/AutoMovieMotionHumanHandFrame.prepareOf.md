# src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf

## @evidence ../../../../../../src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf

Motion primitive. `prepareOf` returns a reader from resolved world bones to a hand surface frame. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOf.ts#prepareHumanHandFrameOf`, which binds the surface through the compiler's hand placement. The primitive computes nothing.

The `resolved` query of `src/primitives/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile` fixes the side, surface and optional shape. This call supplies the body immediately. Resolved bone slots remain inputs to the returned reader.

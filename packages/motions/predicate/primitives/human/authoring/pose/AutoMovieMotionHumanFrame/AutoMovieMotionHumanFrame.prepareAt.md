# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt

Motion primitive preparing a reader of a target's world frame. It declares the `at` query to `AutoMovieMotionFrameCompiler`, which selects `packages/motions/src/internal/reference-frames/prepareReferenceFrameAt.ts#prepareReferenceFrameAt`.

A fixed world target is returned unchanged; any other target is bound through `packages/motions/src/internal/reference-frames/prepareExternalHumanFrame.ts#prepareExternalHumanFrame`, which reads the frame from the posture and providers, with the optional delay. The primitive computes nothing.

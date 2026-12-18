# src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.of

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.of

The one-argument primitive uses `src/internal/reference-frames/declareHumanTargetFrame.ts#declareHumanTargetFrame` to name a site or patch and optionally wraps it in a root-oriented between target. Only the context call requests target resolution from `src/internal/motion-compiler/compileHumanFrameQuery.ts#compileHumanFrameQuery`. Its target service `src/internal/reference-frames/resolveHumanReferenceTarget.ts#resolveHumanReferenceTarget` binds the person, prop or point and computes facing, returning the frame target result or the missing-target refusal.

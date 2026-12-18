# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

This primitive sends the support request and occurrence to `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery`. The rest branch resolves the support at entry via `src/internal/reference-frames/prepareHumanFrame.ts#prepareHumanFrame` and propagates a failed binding. On success the compiler supplies its height and the body to `src/internal/floor-support/prepareHumanFloorRestHeight.ts#prepareHumanFloorRestHeight`. The public result contains the resulting posture-to-height reader or the finding.
# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareRest

The rest query declares a support reference to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile`. Only on binding the occurrence does `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` resolve the entry frame through `src/internal/reference-frames/prepareHumanFrame.ts#prepareHumanFrame`. A failed frame binding returns its finding. On success the compiler supplies the height and body to `src/internal/floor-support/prepareHumanFloorRestHeight.ts#prepareHumanFloorRestHeight`. The SDK returns this posture-to-height reader without measuring contact.

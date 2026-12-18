# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareLower

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareLower

The primitive declares the optional minimum knee angle in the lower query to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile`. It binds the context to that plan. The lower branch of `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` invokes `src/internal/body-kinematics/prepareLowerHumanPosture.ts#prepareLowerHumanPosture` on the entered body. The compiler uses `src/internal/jump/prepareHumanPostureShort.ts#prepareHumanPostureShort` for fixed reach and `src/internal/body-kinematics/prepareLowerHumanPostureToPlants.ts#prepareLowerHumanPostureToPlants` for each posture's root drop. The primitive returns that reader.

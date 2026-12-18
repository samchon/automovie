# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareCarry

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareCarry

The primitive declares the carrier origin to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile`. The carry branch of `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` uses `src/internal/body-kinematics/prepareCarryHumanPosture.ts#prepareCarryHumanPosture` to prepare the inverse and heading before the posture is supplied. The SDK binds the posture to this plan. The compiled frame reader transports the root and world goals while retaining bone attachments.

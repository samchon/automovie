# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareLower

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareLower

This pose primitive requests the lower reader from `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` with the action context and optional knee angle. The compiler binds the entered body through `src/internal/body-kinematics/prepareLowerHumanPosture.ts#prepareLowerHumanPosture`. Its reach and planted-leg services fix the knee allowance and solve the root drop when a posture arrives. The primitive returns the posture reader without adjusting the root.
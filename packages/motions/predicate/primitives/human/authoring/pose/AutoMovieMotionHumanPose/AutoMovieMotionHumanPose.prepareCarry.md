# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareCarry

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareCarry

The carry request gives the original posture and the carrier origin to `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery`. The compiler stages `src/internal/body-kinematics/prepareCarryHumanPosture.ts#prepareCarryHumanPosture` at the origin and then at the posture. Its reader transforms the root, heading and world goals at each new frame while retaining bone attachments. The SDK returns that frame-to-posture reader directly.
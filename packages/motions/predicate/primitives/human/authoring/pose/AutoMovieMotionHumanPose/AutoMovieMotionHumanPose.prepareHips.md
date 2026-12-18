# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips

The primitive declares the hips query to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile` and supplies the occurrence to the resulting binding. The hips branch of `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery` prepares the body's joint reader in `src/internal/rider-placement/equestrian/prepareHipJoints.ts#prepareHipJoints`. At a posture it takes the root and pelvis joint and the rotation from `src/internal/body-kinematics/humanPostureHeading.ts#humanPostureHeading`. The compiler returns both world positions keyed by side. The primitive reads no bone or body measurement.

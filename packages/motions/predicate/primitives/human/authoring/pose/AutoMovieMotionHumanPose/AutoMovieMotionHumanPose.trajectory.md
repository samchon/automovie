# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

## @evidence ../../../../../../src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.trajectory

The primitive passes ITrajectory intact to the trajectory branch of `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery`. The compiler chooses the film refinement and step defaults, forwards marks and breaks when present and binds `src/internal/posture-curves/sampling/prepareHumanSampledTrajectory.ts#prepareHumanSampledTrajectory`. That sampling service owns refinement and returns the time-to-vector reader. The primitive never calls the supplied sample.
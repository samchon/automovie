# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareDisplay

## @evidence ../../../../../src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareDisplay

The display query sent to `src/primitives/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile` selects the display binder in `src/internal/motion-compiler/compileHumanPoseQuery.ts#compileHumanPoseQuery`. The primitive supplies body and optional base and returns its posture-to-pose reader. `src/internal/body-kinematics/prepareDisplayHumanPosture.ts#prepareDisplayHumanPosture` resolves joints and goals through `src/internal/body-kinematics/prepareResolveHumanPosture.ts#prepareResolveHumanPosture`, applies the body projection and restores planted contacts through `src/internal/body-kinematics/prepareRefitHumanPosture.ts#prepareRefitHumanPosture`.

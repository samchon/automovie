# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

Motion primitive for hopping in a fore hobble. Each hop lands the fores together with a 6 degree trunk pitch, then each hind, at the authored hop length counted by hop.

`src/internal/equine-posture/declareEquineSteps.ts#declareEquineSteps` supplies the 0.08 m lift and limb names from `src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS` to `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose`. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` dispatches to `stepsOverEntry` in the same file. It scales the forward stride by cycle and distributes the swing and landing keys across entry. Film playback still refuses the resulting `IAutoMovieMotionMovementLeggedPose`.

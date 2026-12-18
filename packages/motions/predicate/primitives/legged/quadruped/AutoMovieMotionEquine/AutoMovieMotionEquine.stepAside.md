# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

Motion primitive for stepping sideways hoof by hoof. It orders near fore, near hind, far fore and far hind, each landing the authored width to the named side.

`src/internal/equine-posture/declareEquineSteps.ts#declareEquineSteps` declares the limb order from `src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS` and a 0.08 m lift. `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose` invokes `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys`. Its `stepsOverEntry` branch signs the lateral offset and times each hoof's swing and landing. The result is an `IAutoMovieMotionMovementLeggedPose` whose playback is unsupported.

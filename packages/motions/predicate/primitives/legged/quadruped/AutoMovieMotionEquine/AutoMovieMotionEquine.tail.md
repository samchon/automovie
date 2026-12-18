# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

Motion primitive for the tail raised, clamped or swishing. It holds an authored tail pitch, or for a swish declares a 30 degree, once-a-second sideways shake over the hold window.

A fixed pitch goes through `src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The swish goes directly to the same `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose` entry. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` gives the swish the hold interval. Playback of the `IAutoMovieMotionMovementLeggedPose` remains unsupported.

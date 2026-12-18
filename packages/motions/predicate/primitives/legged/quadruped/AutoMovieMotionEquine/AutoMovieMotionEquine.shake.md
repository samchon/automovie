# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

Motion primitive for a whole-body shake. It declares neck and trunk oscillations at 3 cycles a second, 25 and 6 degrees, over the act's authored window.

`src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose` receives both shake requests. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` assigns the full entry through exit interval to each. The compiler does not play the resulting `IAutoMovieMotionMovementLeggedPose`.

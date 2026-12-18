# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin

Motion primitive for turning in place. It declares the total heading change, a 15 degree round limit, the pivot hooves and the step order from the outside fore.

The turn sign selects the outside hooves. `src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` requests the heading at hold share zero through `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose`. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` times this key in the `IAutoMovieMotionMovementLeggedPose`. No playback service splits the turn into steps.

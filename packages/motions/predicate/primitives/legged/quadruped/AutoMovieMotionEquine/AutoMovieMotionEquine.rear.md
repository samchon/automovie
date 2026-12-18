# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

Motion primitive for a horse rearing. It holds a `rear` posture of the authored pitch after a 0.06 m gathering shift, ending square.

`src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` sends the gather and held posture to `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose`. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` places the gather halfway through entry. The movement service rejects `leggedPose` before fitting balance on the hind hooves.

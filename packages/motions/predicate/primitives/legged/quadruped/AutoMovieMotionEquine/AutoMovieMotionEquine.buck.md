# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

Motion primitive for one buck or a run of crow hops. It alternates `buck` keys of the negated authored pitch with stands, spreading their shares evenly over the hold.

The primitive spaces its buck and stand shares by count. `src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` passes those shares to `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose`. The keyed branch of `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` translates each share to a film second. Film playback still refuses `leggedPose`.

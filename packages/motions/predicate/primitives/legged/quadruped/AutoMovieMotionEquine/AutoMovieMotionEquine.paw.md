# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

Motion primitive for pawing. It alternates one forehoof between 0.12 m ahead and 0.08 m behind its rest place, unloaded, over the authored strokes spread evenly across the hold.

`src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.leggedPose` receives both reaches and the stroke count. `src/internal/motion-compiler/movement/compileLeggedPoseKeys.ts#compileLeggedPoseKeys` calls `alternate` to space both keys of every stroke. The resulting `IAutoMovieMotionMovementLeggedPose` has no solver for the scrape or balance.

# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

Motion primitive for pawing. It alternates one forehoof between 0.12 m ahead and 0.08 m behind its rest place, unloaded, over the authored strokes spread evenly across the hold.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The compiler rejects `leggedPose` before solving the scrape or balancing on three legs.

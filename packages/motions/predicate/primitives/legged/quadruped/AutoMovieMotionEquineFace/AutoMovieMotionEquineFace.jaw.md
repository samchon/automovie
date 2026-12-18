# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

## @evidence ../../../../../src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

Motion primitive for chewing, holding the jaw open or yawning. It picks the action's jaw angle and, for chewing, adds a shake at the cited rate, written as 47.1 per minute in seconds, across the hold. The shake runs from the start plus the entry to that plus the hold.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The jaw has no playback because the compiler rejects `leggedPose`.

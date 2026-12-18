# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

## @evidence ../../../../../../src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

Motion primitive. It declares a route that the body walks or runs between two instants: a `travel` part with the arrival frame, passed frames, pace, gait, facing and window. The context overload passes the occurrence and supplied phases to prepareBaseTravel directly and returns the prepared part result. Footfalls, speed and standing at either end are planned by `packages/motions/src/internal/motion-compiler/support/prepareBaseTravel.ts#prepareBaseTravel` from the returned `IAutoMovieMotionHumanPartTravel`.

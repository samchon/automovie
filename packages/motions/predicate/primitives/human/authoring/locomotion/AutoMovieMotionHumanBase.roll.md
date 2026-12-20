# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a forward or backward roll over the back from standing back to standing as a transverse tumble operation with authored instants, signed turn and tucked posture for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The direction selects the sign of one transverse turn. The author supplies the tuck and the instants of the turn and recovery. The compiler solves the trajectory.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanBase.roll declares: It declares a forward or backward roll over the back from standing back to standing as a transverse tumble operation with authored instants, signed turn and tucked posture for the Motion compiler. The public SDK tests packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("roll returns forward from standing" and "roll returns backward from standing") exercise AutoMovieMotionHumanBase.roll through AutoMovieMotionCompiler.human in both directions with the authored down, tuck, over and up instants, expecting a rolled tumble that ends standing with its rolled or risen event; the compiler currently refuses both at axis because a turn about the transverse axis has no rolling law here.

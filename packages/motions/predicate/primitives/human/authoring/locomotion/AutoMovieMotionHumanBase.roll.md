# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a forward or backward roll over the back from standing back to standing as a transverse tumble operation with authored instants, signed turn and tucked posture for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The direction selects the sign of one transverse turn. The author supplies the tuck and the instants of the turn and recovery. The compiler solves the trajectory.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.roll`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

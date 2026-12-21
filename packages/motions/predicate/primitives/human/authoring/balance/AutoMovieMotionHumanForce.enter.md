# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.enter

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares an entry into a partner's stance or throwing space over an authored clock window; the Motion compiler resolves the approach and fulcrum alignment.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the caller's props directly in the literal `forceEnter` operation without solving partner contacts or positions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"enter and pivot bind partner fulcrum and contact regions on the declared clock"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts` constructs `AutoMovieMotionHumanForce.enter`, verifies its declaration fields, and admits it through `AutoMovieCompiler.motion.program`. Played partner entry kinematics are not exercised by this unit test.

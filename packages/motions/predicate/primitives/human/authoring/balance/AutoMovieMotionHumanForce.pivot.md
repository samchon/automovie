# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pivot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a partner-contact pivot about a fulcrum region on the authored clock; the Motion compiler resolves the turn and partner loading.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the caller's props directly in the literal `forcePivot` operation without solving partner kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"enter and pivot bind partner fulcrum and contact regions on the declared clock"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts` constructs `AutoMovieMotionHumanForce.pivot`, verifies its fulcrum and contact region bindings, and admits it through `AutoMovieCompiler.motion.program`. Played pivot kinematics are not exercised by this unit test.

# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a body point driving through a target at a speed and returning; the Motion compiler plans the strike path and velocity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `strike` operation record without evaluating any strike position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.strike: Motion primitive. It declares a body point driving through a target at a speed and returning; the Motion compiler plans the strike path and velocity. The public SDK test `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` ("reach strike keeps the striking point, target and speed") exercises `AutoMovieMotionHumanReach.strike` directly and asserts that reach strike keeps the striking point, target and speed.

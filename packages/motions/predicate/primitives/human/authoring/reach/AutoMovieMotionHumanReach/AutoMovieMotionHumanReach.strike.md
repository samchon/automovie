# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a body point driving through a target at a speed and returning; the Motion compiler plans the strike path and velocity.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `strike` operation record without evaluating any strike position.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` imports `AutoMovieMotionHumanReach` from `@automovie/motions`, builds a palm `strike` operation at 4 m/s with `outcome: { type: "land" }`, asserts `struck.type === "strike"`, and admits it through `AutoMovieCompiler.motion.program`. Played palm impact, return to entry, and speed scaling are not exercised by this unit test.

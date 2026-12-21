# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachBoth` operation holding the two arms' declared stages and recourse; the Motion compiler solves both arms together and lets one hand's goal follow the other arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and performs no computation, only tagging `props` with the `reachBoth` operation type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` imports `AutoMovieMotionHumanReach` from `@automovie/motions`, builds a `reachBoth` operation with left and right palm targets (`LEFT_POINT`, `RIGHT_POINT`) over `hold`..`back`, asserts `both.type === "reachBoth"`, and admits it in a compiled program via `AutoMovieCompiler.motion.program`. Played palm contact and return-to-entry bounds for `reachBoth` are not exercised by this unit test.

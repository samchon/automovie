# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.overHead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a rigid shell or neck loop going over a head, or coming off; the Motion compiler solves the overhead arm, head and prop path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `reachOverHead` operation with the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` imports `AutoMovieMotionHumanReach` from `@automovie/motions`, builds a `reachOverHead` operation for putting on `helmet` across `lifted`/`placed`/`release`, asserts `overHead.type === "reachOverHead"`, and admits it through `AutoMovieCompiler.motion.program`. Played helmet placement over the crown is exercised by the feature case `helmet-put-on` rather than this unit test.

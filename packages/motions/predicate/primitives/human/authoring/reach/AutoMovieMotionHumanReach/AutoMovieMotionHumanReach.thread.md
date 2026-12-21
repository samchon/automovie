# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a limb passing through or withdrawing from a garment opening between the named instants; the Motion compiler solves the limb path and the opening contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it returns the literal `reachThread` operation with its props unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` imports `AutoMovieMotionHumanReach` from `@automovie/motions`, builds a `reachThread` operation threading `rightArm` `on` through `jacket` `rightSleeveOpening` over `hold`..`back`, asserts `threaded.type === "reachThread"`, and admits it through `AutoMovieCompiler.motion.program`. Played sleeve-opening traversal on a worn jacket is exercised by the feature case `handling-jacket-sleeves-in` rather than this unit test.

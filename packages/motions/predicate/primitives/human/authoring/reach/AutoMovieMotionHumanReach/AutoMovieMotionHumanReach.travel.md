# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `effector` length naming the limb, effector and target whose approach or transport the Motion compiler measures.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply spreads the provided limb, effector and target fields beside the literal `type: "effector"` tag.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` imports `AutoMovieMotionHumanReach` from `@automovie/motions` and asserts `Reach.travel({ limb: "rightArm", side: "right", target })` returns `{ type: "effector", limb: "rightArm", side: "right", target }`. Scaling approach duration by measured target distance during playback is not directly asserted by this unit test.

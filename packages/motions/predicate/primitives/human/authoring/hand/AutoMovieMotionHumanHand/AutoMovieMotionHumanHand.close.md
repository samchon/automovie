# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.close

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares fingers closing on a site, holding and opening with `gripClosed` and `gripOpen` events; the Motion compiler fits the digits and reports the contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only creates the `handClose` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("close closes the hand on the hammer's grip from its closing instant until it opens, the arm bringing it there, for any body") plays right-hand grip closure on a hammer handle and release on both `m-average` and `f-small`, verifying grip contact over the closed window and release afterward. The test passes on HEAD.

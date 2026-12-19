# src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.close

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares fingers closing on a site, holding and opening with `gripClosed` and `gripOpen` events; the Motion compiler fits the digits and reports the contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and only creates the `handClose` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanHand.close: Motion primitive. It declares fingers closing on a site, holding and opening with `gripClosed` and `gripOpen` events; the Motion compiler fits the digits and reports the contact. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.test.ts` ("hand close keeps the site, grip kind and closing interval") exercises `AutoMovieMotionHumanHand.close` directly and asserts that hand close keeps the site, grip kind and closing interval.

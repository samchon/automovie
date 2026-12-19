# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the back of an open hand resting on a site with a turn and `grip`/`release` events; the Motion compiler fits the contact and timing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `handBack` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGrip.handBack: Motion primitive. It declares the back of an open hand resting on a site with a turn and `grip`/`release` events; the Motion compiler fits the contact and timing. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("grip handBack keeps the contacted site, hand, turn and instants") exercises `AutoMovieMotionHumanGrip.handBack` directly and asserts that grip handBack keeps the contacted site, hand, turn and instants.

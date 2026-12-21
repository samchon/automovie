# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.cord

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The cord references the owner placement and its span. The compiler resolves the two anchors and simulates the hanging particles.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanObject.cord` returns an `IProp` descriptor tagging `soft: { type: "cord", owner: owner.id, span, ...material }` at the owner's frame without allocating particles or simulating catenary physics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.test.ts checks both anchors and the reach of every particle at three film instants, with eight and twenty-four links. The case has not been run on the new SDK.

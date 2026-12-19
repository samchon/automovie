# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.crew

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the mutual cast of five gun crew stations mapping roles n1, n2, n3, gunner and n4 onto their drill acts; the compiler joins their chains.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Returns cannonCrewMutualRecord, whose role switch only selects authored action names and parameter fields into a literal cast record, without computing motion or timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.crew: Declares the mutual cast of five gun crew stations mapping roles n1, n2, n3, gunner and n4 onto their drill acts; the compiler joins their chains. The public SDK test `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` ("cannon-crew") exercises `AutoMovieMotionHumanCannon.crew` through the compiled cannon feature case.

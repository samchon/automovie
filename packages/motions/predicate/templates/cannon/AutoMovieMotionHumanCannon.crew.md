# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.crew

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the mutual cast of five gun crew stations mapping roles n1, n2, n3, gunner and n4 onto their drill acts; the compiler joins their chains.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Returns cannonCrewMutualRecord, whose role switch only selects authored action names and parameter fields into a literal cast record, without computing motion or timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.crew: Declares the mutual cast of five gun crew stations mapping roles n1, n2, n3, gunner and n4 onto their drill acts; the compiler joins their chains. The SDK test file `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` plays the feature case `cannon-crew`. Five average performers stand at the stock field gun's stations with their implements taken up. Each station's act comes from the `crew()` cast for its role, and the five are played together through the public chain. The case requires each station's act to publish `ready` before `relax`: n1's sponge, n2's load, n3's prime, the gunner's point and n4's pullLanyard.

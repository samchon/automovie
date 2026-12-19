# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.crew

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares the mutual cast of five gun crew stations mapping roles n1, n2, n3, gunner and n4 onto their drill acts; the compiler joins their chains.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Returns cannonCrewMutualRecord, whose role switch only selects authored action names and parameter fields into a literal cast record, without computing motion or timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.crew` keeps its promise: Declares the mutual cast of five gun crew stations mapping roles n1, n2, n3, gunner and n4 onto their drill acts; the compiler joins their chains. The SDK case `cannon-crew` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` casts the five station roles through `AutoMovieMotionHumanChain.together` and exercises each station's ready-to-relax order over the staged gun and implements, with the shared motion bounds of joint limits, clearance, continuity and determinism.

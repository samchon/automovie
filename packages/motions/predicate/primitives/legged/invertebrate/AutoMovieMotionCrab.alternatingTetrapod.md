# src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.alternatingTetrapod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring two alternating sets of four crab feet with half-stride lag and opposition; the compiler times the footfalls.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls metachronal after supplying literal lag and opposition values of one half, forwarding the authored duty and clock without evaluating phases.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionCrab.alternatingTetrapod` keeps its promise: Returns an entity movement declaring two alternating sets of four crab feet with half-stride lag and opposition; the compiler times the footfalls. The invertebrate legged laws are checked by `src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.test.ts`; no dedicated SDK case yet drives this crab gait.

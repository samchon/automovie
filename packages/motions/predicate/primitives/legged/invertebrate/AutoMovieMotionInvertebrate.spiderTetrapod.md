# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.spiderTetrapod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an alternating spider tetrapod stride over four leg pairs; the compiler phases the eight feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Calls alternate to produce a literal stride travel with half-duty and half-phase fields, forwarding the authored pairs and clock unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionInvertebrate.spiderTetrapod: Returns an entity movement declaring an alternating spider tetrapod stride over four leg pairs; the compiler phases the eight feet. The public SDK test `packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.test.ts` ("spiderTetrapod publishes a stride cycle with alternating tetrapod footfalls") exercises `AutoMovieMotionInvertebrate.spiderTetrapod` directly and asserts that spiderTetrapod publishes a stride cycle with alternating tetrapod footfalls.

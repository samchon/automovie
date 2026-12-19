# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a disc released leaning on its rim over a support plane; the compiler simulates the spin-down to flat.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal disc shape and identity placement from the authored point, start and disc fields, attaching the plane without computing the rim contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.spinDown: Returns a rigid movement declaring a disc released leaning on its rim over a support plane; the compiler simulates the spin-down to flat. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("spinDown lays a leaning disc flat on its support") exercises `AutoMovieMotionProp.spinDown` directly and asserts that spinDown lays a leaning disc flat on its support.

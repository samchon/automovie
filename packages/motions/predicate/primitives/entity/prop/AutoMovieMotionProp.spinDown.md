# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a disc released leaning on its rim over a support plane; the compiler simulates the spin-down to flat.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal disc shape and identity placement from the authored point, start and disc fields, attaching the plane without computing the rim contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.spinDown` keeps its promise: Returns a rigid movement declaring a disc released leaning on its rim over a support plane; the compiler simulates the spin-down to flat. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

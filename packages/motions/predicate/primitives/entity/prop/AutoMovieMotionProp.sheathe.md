# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a mate movement declaring the blade seated in the carrier along the authored socket line; the compiler solves insertion and withdrawal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal socket seat record from the carrier, blade and params references without placing either prop.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.sheathe` keeps its promise: Returns a mate movement declaring the blade seated in the carrier along the authored socket line; the compiler solves insertion and withdrawal. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

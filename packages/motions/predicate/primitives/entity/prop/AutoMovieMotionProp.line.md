# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a line movement declaring a strap, rope or cord taut between moving things; the compiler solves the line.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored line props into a literal line movement record without sampling or solving the cord.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.line` keeps its promise: Returns a line movement declaring a strap, rope or cord taut between moving things; the compiler solves the line. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

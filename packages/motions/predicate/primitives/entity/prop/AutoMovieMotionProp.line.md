# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a line movement declaring a strap, rope or cord taut between moving things; the compiler solves the line.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored line props into a literal line movement record without sampling or solving the cord.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.line: Returns a line movement declaring a strap, rope or cord taut between moving things; the compiler solves the line. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("line declares a taut cord through the authored world targets") exercises `AutoMovieMotionProp.line` directly and asserts that line declares a taut cord through the authored world targets.

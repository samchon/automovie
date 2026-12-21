# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Place commands in execution order and require each caution to follow the previous command.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanCue.orders` returns `{ type: "orders", orders }` without sorting execution commands, subtracting caution offsets or checking command overlaps locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"orders commands by execution time and places each caution before it, refusing an overlapped caution"` in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` prepares `AutoMovieMotionHumanCue.orders` through the public motion session, verifying chronological ordering of `march`, `left` and `halt` with their cautions, repeatability, and refusals for overlapping or nonpositive cautions.

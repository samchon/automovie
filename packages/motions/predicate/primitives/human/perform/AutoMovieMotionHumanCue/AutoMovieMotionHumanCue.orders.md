# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the authored commands to the compiler entry point `AutoMovieMotionCueCompiler.orders`, which places each preparatory word and word of execution or refuses a caution, and returns that result unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.orders only forwards its commands to `AutoMovieMotionCueCompiler.orders`; it computes no command order or caution second itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.orders returns the commands in order of execution, each with its `${word}Caution` placed `caution` seconds before it. The public SDK test "orders commands by execution time and places each caution before it, refusing an overlapped caution" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` checks this. It checks the track of three commands given out of order and that a repeated call returns the same track. It also checks the refusal at `orders[1].caution` of a caution that reaches back over the command before it, which keeps that earlier command, and the refusal of a caution of zero with no track.

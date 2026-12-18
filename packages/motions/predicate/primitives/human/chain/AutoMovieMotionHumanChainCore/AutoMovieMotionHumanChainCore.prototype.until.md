# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.until

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Tags the last appended intent with its until cut through src/internal/human-action-chain/cutHumanActionChain.ts#cutHumanActionChain and derives the updated chain node.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.until calls cutHumanActionChain, which checks that the last part is an uncut intent and returns a sequence with the until field copied; it computes no cut time or transition.

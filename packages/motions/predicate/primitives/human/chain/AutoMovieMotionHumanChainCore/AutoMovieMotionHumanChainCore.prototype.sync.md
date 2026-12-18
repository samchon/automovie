# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Aligns the last action to an instant through src/internal/human-action-chain/syncHumanActionChain.ts#syncHumanActionChain, which builds an AutoMovieCoreComposition.at node with the authored offset, event and alignment.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.sync delegates to syncHumanActionChain, which names hit tracks, copies latency through syncHumanActionChainApplyLatency and wraps the action in an at node; no synchronization timing is solved in the primitive.

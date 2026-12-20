# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Aligns the last action to an instant through src/internal/human-action-chain/syncHumanActionChain.ts#syncHumanActionChain, which builds an AutoMovieMotionComposition.at node with the authored offset, event and alignment.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.sync delegates to syncHumanActionChain, which names hit tracks, copies latency through syncHumanActionChainApplyLatency and wraps the action in an at node; no synchronization timing is solved in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanChainCore.prototype.sync declares that an action starts on a named cue or event of another source. The public SDK scenario in test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts exercises .sync() on the 90 bpm score beat and checks the third-beat start; feature cases under packages/motions/src/executable/cases/feature/ also bind cued starts through .sync().

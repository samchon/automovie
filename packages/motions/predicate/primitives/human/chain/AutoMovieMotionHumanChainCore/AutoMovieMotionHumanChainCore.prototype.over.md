# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Layers other actions over the last appended one through src/internal/human-action-chain/overlayHumanActionChain.ts#overlayHumanActionChain, validating the carrier and marking the overlay built by the supplied chain callback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.over calls overlayHumanActionChain, which checks the last part is an intent or carried action, runs the overlay chain builder to append declarations and marks that node; it plans no overlay motion and leaves channel claims to the Motion compiler.

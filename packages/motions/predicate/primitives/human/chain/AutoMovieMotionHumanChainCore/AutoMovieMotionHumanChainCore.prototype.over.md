# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Layers other actions over the last appended one through src/internal/human-action-chain/overlayHumanActionChain.ts#overlayHumanActionChain, validating the carrier and marking the overlay built by the supplied chain callback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.over calls overlayHumanActionChain, which checks the last part is an intent or carried action, runs the overlay chain builder to append declarations and marks that node; it plans no overlay motion and leaves channel claims to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanChainCore.prototype.over declares that the chain overlays a later action over the body the earlier actions moved. The public SDK scenario in test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts ("An SDK consumer composes shipped motions with the grammar's operators through the package entries alone") exercises the operator alongside the feature cases in packages/motions/src/executable/cases/feature/ that use .over() on chains.

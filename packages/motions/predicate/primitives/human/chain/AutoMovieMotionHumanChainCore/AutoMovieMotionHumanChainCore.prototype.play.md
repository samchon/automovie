# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Appends a template playing intent by calling src/internal/human-action-chain/createHumanActionIntent.ts#createHumanActionIntent and the core chain's next method, recording the template, parameters and anchor as declaration data.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.play uses createHumanActionIntent to build the intent record and AutoMovieMotionChain.next to wrap it; it does not evaluate the template or plan the action, which the Motion compiler does when constructing the performance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanChainCore.prototype.play declares: Appends a template playing intent by calling src/internal/human-action-chain/createHumanActionIntent.ts#createHumanActionIntent and the core chain's next method, recording the template, parameters and anchor as declaration data. The public SDK test packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.test.ts ("play appends a template with its parameters and anchor as the next action", "play refuses a duplicate anchor when the composition is prepared") composes two hold actions through AutoMovieMotionHumanChain.subject().play and AutoMovieMotionHumanPerformance.prepare, checks the segments keep the authored names and anchors in order with contiguous one-second spans and repeatable results, and checks duplicate anchors fail with a parameter finding on anchor naming the duplicate.

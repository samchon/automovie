# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Appends a template playing intent by calling src/internal/human-action-chain/createHumanActionIntent.ts#createHumanActionIntent and the core chain's next method, recording the template, parameters and anchor as declaration data.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.play uses createHumanActionIntent to build the intent record and AutoMovieCoreChain.next to wrap it; it does not evaluate the template or plan the action, which the Motion compiler does when constructing the performance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanChainCore.prototype.play declares: Appends a template playing intent by calling src/internal/human-action-chain/createHumanActionIntent.ts#createHumanActionIntent and the core chain's next method, recording the template, parameters and anchor as declaration data. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.until

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Tags the last appended intent with its until cut through src/internal/human-action-chain/cutHumanActionChain.ts#cutHumanActionChain and derives the updated chain node.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChainCore.until calls cutHumanActionChain, which checks that the last part is an uncut intent and returns a sequence with the until field copied; it computes no cut time or transition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanChainCore.prototype.until declares that the preceding action is cut at the named share or instant. The public SDK scenario in test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts exercises .until({ type: "share", ratio: 0.5 }) and checks the half-second cut in the compiled performance.

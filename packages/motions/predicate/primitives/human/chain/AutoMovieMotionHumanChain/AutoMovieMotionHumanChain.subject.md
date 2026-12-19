# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Creates an empty chain for one performer by calling src/internal/human-action-chain/emptyHumanActionChain.ts#emptyHumanActionChain and constructing AutoMovieMotionHumanChain with the subject.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChain.subject calls emptyHumanActionChain to allocate an empty sequence declaration and returns the chain wrapper; it plans no motion and calls no solver.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanChain.subject declares: Creates an empty chain for one performer by calling src/internal/human-action-chain/emptyHumanActionChain.ts#emptyHumanActionChain and constructing AutoMovieMotionHumanChain with the subject. The public SDK feature cases in packages/motions/src/executable/cases/feature/aerialFeatures.ts ("land", "aerial-jump-up", "jump"); packages/motions/src/executable/cases/feature/affordanceFeatures.ts ("operate") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

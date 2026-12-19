# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares stepping in a fighting stance without crossing the feet as a stepShuffle operation with the authored travel, first-foot window, following step, turn, lead change and repetition options.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal stepShuffle declaration with the caller's props unchanged and invokes no helper; the compiler plans the shuffle footfalls and stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.shuffle declares: It declares stepping in a fighting stance without crossing the feet as a stepShuffle operation with the authored travel, first-foot window, following step, turn, lead change and repetition options. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "shuffle travels in a fighting stance without crossing the feet") compiles AutoMovieMotionHumanStep.shuffle with first-foot and follow-step windows, checks the stance displacement, step1 event, dual contacts, equal-window refusal, and shared verdicts and determinism; the public feature case locomotion-side-shuffle exercises the same shuffle through the template.

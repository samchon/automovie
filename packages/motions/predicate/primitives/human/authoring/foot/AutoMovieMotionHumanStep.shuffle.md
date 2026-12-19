# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares stepping in a fighting stance without crossing the feet as a stepShuffle operation with the authored travel, first-foot window, following step, turn, lead change and repetition options.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal stepShuffle declaration with the caller's props unchanged and invokes no helper; the compiler plans the shuffle footfalls and stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.shuffle declares: It declares stepping in a fighting stance without crossing the feet as a stepShuffle operation with the authored travel, first-foot window, following step, turn, lead change and repetition options. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

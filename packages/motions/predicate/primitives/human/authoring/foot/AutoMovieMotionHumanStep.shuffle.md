# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares stepping in a fighting stance without crossing the feet as a stepShuffle operation with the authored travel, first-foot window, following step, turn, lead change and repetition options.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal stepShuffle declaration with the caller's props unchanged and invokes no helper; the compiler plans the shuffle footfalls and stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` calls `AutoMovieMotionHumanStep.shuffle`, checks its emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding down an incline on both soles as a glide operation made through AutoMovieMotionHumanBase.slide with the authored plane, friction coefficient and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It adds the literal soles part to the authored props and forwards them to AutoMovieMotionHumanBase.slide; no incline, slip or stopping computation happens in this primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` calls `AutoMovieMotionHumanStep.slip`, checks its emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

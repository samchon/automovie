# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.follow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares walking with a partner while keeping the entered offset as a stepLocomote operation in walk mode with the authored partner and anchor in its entrain field, which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls the local locomote constructor with literal walk mode, start and end names and an entrain record built only from the partner and anchor props; no tracking, trailing or pace calculation happens here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` calls `AutoMovieMotionHumanStep.follow`, checks its emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

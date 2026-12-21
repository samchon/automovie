# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares climbing a flight of stairs up or down one step at a time from the act's start as a stepClimb operation carrying the flight, foot pattern, lead foot, prop, rail and arrival for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body wraps the authored props directly in the literal stepClimb record and calls no helper or geometric routine; stair placement and support resolution belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` calls `AutoMovieMotionHumanStep.climb`, checks its emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.prepareLocomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed locomotion on its own clock by binding the stepLocomote operation from start to end and declaring a travel phase whose length references that operation for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only builds the stepLocomote declaration through the local locomote constructor and wraps it with a measureLocomote operation reference and literal fixed and event flags; no duration or path is calculated here, and the compiler computes the clock.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` calls `AutoMovieMotionHumanStep.prepareLocomote`, checks its emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

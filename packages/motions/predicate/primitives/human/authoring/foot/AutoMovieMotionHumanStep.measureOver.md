# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound stride over an obstacle as an operation-length reference naming the operation and optional start and end events, which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal operation length record by spreading the chosen span beside the operation and performs no arithmetic or helper call; timing remains compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"over and measureOver cross a kerb and land both feet beyond it"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` plays `AutoMovieMotionHumanStep.measureOver` through `AutoMovieCompiler.motion.prepare`. The test currently fails with `motion.stepOver` `kind: "parameter"` (`"The fixed obstacle does not define a straight crossing."`).

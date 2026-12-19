# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound stride over an obstacle as an operation-length reference naming the operation and optional start and end events, which the Motion compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal operation length record by spreading the chosen span beside the operation and performs no arithmetic or helper call; timing remains compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.measureOver declares: It declares the length of a phase of a bound stride over an obstacle as an operation-length reference naming the operation and optional start and end events, which the Motion compiler resolves. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "measureOver times a phase from the stride's swing events") compiles a clock whose lead and trail phases use AutoMovieMotionHumanStep.measureOver spans, checks the leadContact and trailContact ordering, end standing, feet beyond the kerb, and the shared verdicts and determinism.

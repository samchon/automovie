# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureLocomote

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound locomotion as an operation-length reference naming the operation and optional start and end events for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal operation length record with the supplied span spread beside the operation and calls no helper; the compiler evaluates the duration.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.measureLocomote declares: It declares the length of a phase of a bound locomotion as an operation-length reference naming the operation and optional start and end events for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound swim as an operation-length reference naming the swim and optional start and end events for the Motion compiler to measure.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds only the literal operation length record from the swim reference and optional span, calling no helper or duration calculation.

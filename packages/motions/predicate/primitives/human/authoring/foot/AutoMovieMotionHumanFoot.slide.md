# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding a standing foot along its support and stopping as a footSlide operation carrying the authored foot, window, travel distance and bearing part for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal footSlide declaration with the caller's props unchanged and calls no private helper; the compiler computes the sliding support path.

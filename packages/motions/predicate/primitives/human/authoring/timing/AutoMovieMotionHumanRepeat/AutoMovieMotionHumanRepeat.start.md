# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.start

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the stroke's first point or frame through src/internal/motion-compiler/timing/readRepeatStart.ts#readRepeatStart for the authored repeated stroke; the Motion compiler supplies the frame or the parameter refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.start delegates directly to the compiler's readRepeatStart service and performs no stroke-goal inspection or point extraction itself.

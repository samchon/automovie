# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pattern

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the footfall steps and swing lift of a repeating footprint pattern beside the entered footprints, as footwork data the Motion compiler solves on the actual stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareFootPattern, which only cycles the authored pattern rows by lead side and builds proportional heading targets and lift shares from authored parameters; no contact position is computed there, and the compiler resolves the steps.

# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pattern

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the footfall steps and swing lift of a repeating footprint pattern beside the entered footprints, as footwork data the Motion compiler solves on the actual stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareFootPattern, which only cycles the authored pattern rows by lead side and builds proportional heading targets and lift shares from authored parameters; no contact position is computed there, and the compiler resolves the steps.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.pattern declares: It returns the footfall steps and swing lift of a repeating footprint pattern beside the entered footprints, as footwork data the Motion compiler solves on the actual stance. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts ("AutoMovieMotionHumanFoot declarations", "pattern lays the lead footfall with its clearance") compiles AutoMovieMotionHumanBase.footwork with AutoMovieMotionHumanFoot.pattern for left and right leads and two clearances, checks the leading swing, planted trail foot, clearance scaling, and shared verdicts and determinism.

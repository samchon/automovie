# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a flight without turning as a flight operation carrying the authored launch, flying point, gravity, landing, arrival shape and instants, returning the declaration that emits apex from the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the caller props in the literal flight declaration with tag flight and reaches no helper; the compiler integrates the ballistic arc, apex and arrival placement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"takeoff, arc and land execute a continuous course jump and return standing"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts` composes `AutoMovieMotionHumanFlight.arc` through `AutoMovieCompiler.motion.prepare`. The test currently fails because the prepared event list omits `"takeoff"` (containing only `"start"`).

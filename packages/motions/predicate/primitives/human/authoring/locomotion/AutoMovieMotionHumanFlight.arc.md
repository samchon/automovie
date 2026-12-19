# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a flight without turning as a flight operation carrying the authored launch, flying point, gravity, landing, arrival shape and instants, returning the declaration that emits apex from the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the caller props in the literal flight declaration with tag flight and reaches no helper; the compiler integrates the ballistic arc, apex and arrival placement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFlight.arc declares: It declares a flight without turning as a flight operation carrying the authored launch, flying point, gravity, landing, arrival shape and instants, returning the declaration that emits apex from the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts ("AutoMovieMotionHumanFlight declarations in a composition", "a push emits the takeoff and hands a continuous root to the flight after it", "a turning flight closes, peaks and opens") exercises this behavior through the public SDK and checks the compiled result.

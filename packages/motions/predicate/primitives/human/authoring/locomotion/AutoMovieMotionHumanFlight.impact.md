# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a velocity-only launch with a simultaneous two-foot landing as a flightImpact operation carrying the authored launch, instants, landing part, surface and postures for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal flightImpact declaration from its props unchanged and calls no helper; launch velocity handling and touchdown absorption are computed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFlight.impact declares: It declares a velocity-only launch with a simultaneous two-foot landing as a flightImpact operation carrying the authored launch, instants, landing part, surface and postures for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts ("AutoMovieMotionHumanFlight declarations in a composition", "a push emits the takeoff and hands a continuous root to the flight after it", "a turning flight closes, peaks and opens") exercises this behavior through the public SDK and checks the compiled result.

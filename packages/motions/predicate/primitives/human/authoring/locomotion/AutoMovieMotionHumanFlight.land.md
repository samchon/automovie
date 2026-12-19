# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares absorbing a touchdown and settling on the bearing feet, back or chest as a flightLand operation carrying the authored surface or fixture, knee depth and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal flightLand record from its props unchanged without helper calls; the compiler computes touchdown contact, absorption pose, support settlement and recovery.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFlight.land declares: It declares absorbing a touchdown and settling on the bearing feet, back or chest as a flightLand operation carrying the authored surface or fixture, knee depth and instants for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts ("AutoMovieMotionHumanFlight declarations in a composition", "a push emits the takeoff and hands a continuous root to the flight after it", "a turning flight closes, peaks and opens") exercises this behavior through the public SDK and checks the compiled result.

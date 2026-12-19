# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.rotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a flight with somersaults or twists as a flight operation carrying the authored turns, held shape, launch, landing and instants, emitting closed, apex and opened cues through the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body separates the authored shape option from the flight props and either keeps the straight flight literal or injects the cited FLIGHT_SHAPES joint-angle data for the named shape; it performs no rotation integration or pose solve, leaving the turning flight to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFlight.rotate declares: It declares a flight with somersaults or twists as a flight operation carrying the authored turns, held shape, launch, landing and instants, emitting closed, apex and opened cues through the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts ("AutoMovieMotionHumanFlight declarations in a composition", "a push emits the takeoff and hands a continuous root to the flight after it", "a turning flight closes, peaks and opens") exercises this behavior through the public SDK and checks the compiled result.

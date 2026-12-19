# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a vertical fall and rebound on a virtual elastic cord as a flightTether operation with the authored anchor, cord, window and velocity, which the Motion compiler resolves as slack free fall and damped spring oscillation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied props in the literal flightTether record and performs no helper call; spring and free-fall integration are compiler physics work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFlight.tether declares: It declares a vertical fall and rebound on a virtual elastic cord as a flightTether operation with the authored anchor, cord, window and velocity, which the Motion compiler resolves as slack free fall and damped spring oscillation. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts ("AutoMovieMotionHumanFlight declarations in a composition", "a push emits the takeoff and hands a continuous root to the flight after it", "a turning flight closes, peaks and opens") exercises this behavior through the public SDK and checks the compiled result.

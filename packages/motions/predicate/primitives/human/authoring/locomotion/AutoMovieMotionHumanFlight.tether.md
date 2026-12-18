# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a vertical fall and rebound on a virtual elastic cord as a flightTether operation with the authored anchor, cord, window and velocity, which the Motion compiler resolves as slack free fall and damped spring oscillation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied props in the literal flightTether record and performs no helper call; spring and free-fall integration are compiler physics work.

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a vertical fall and rebound on a virtual elastic cord as a flightTether operation with the authored anchor, cord, window and velocity, which the Motion compiler resolves as slack free fall and damped spring oscillation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied props in the literal flightTether record and performs no helper call; spring and free-fall integration are compiler physics work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"bounce, tether, impact and leap declare valid flight operations and refuse unbound services cleanly"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts` admits `AutoMovieMotionHumanFlight.tether` through `AutoMovieCompiler.motion.program` and verifies unbound service refusal in `motion.prepare`.

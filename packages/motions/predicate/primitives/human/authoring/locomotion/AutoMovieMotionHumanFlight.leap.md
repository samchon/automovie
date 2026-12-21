# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.leap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a leap from a moving support at that support's own velocity as a flightLeap operation with the authored seat, push and instants, leaving carry, unfolding and landing to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal flightLeap declaration with props unchanged and invokes no helper or support velocity calculation; the compiler computes the carried launch and landing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"bounce, tether, impact and leap declare valid flight operations and refuse unbound services cleanly"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts` admits `AutoMovieMotionHumanFlight.leap` through `AutoMovieCompiler.motion.program` and verifies unbound service refusal in `motion.prepare`.

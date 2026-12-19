# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounce

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a trampoline bounce bout as a flightBounce operation carrying the authored window, bed and bouncing options unchanged, leaving every flight, bed contact and absorbed landing to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns only the literal flightBounce declaration with the caller props and calls no private helper; the compiler computes rebound heights, timing and support motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFlight.bounce declares: It declares a trampoline bounce bout as a flightBounce operation carrying the authored window, bed and bouncing options unchanged, leaving every flight, bed contact and absorbed landing to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts ("AutoMovieMotionHumanFlight declarations in a composition", "a push emits the takeoff and hands a continuous root to the flight after it", "a turning flight closes, peaks and opens") exercises this behavior through the public SDK and checks the compiled result.

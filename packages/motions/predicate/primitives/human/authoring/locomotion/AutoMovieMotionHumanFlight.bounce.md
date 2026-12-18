# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounce

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a trampoline bounce bout as a flightBounce operation carrying the authored window, bed and bouncing options unchanged, leaving every flight, bed contact and absorbed landing to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns only the literal flightBounce declaration with the caller props and calls no private helper; the compiler computes rebound heights, timing and support motion.

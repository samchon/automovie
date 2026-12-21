# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares absorbing a touchdown and settling on the bearing feet, back or chest as a flightLand operation carrying the authored surface or fixture, knee depth and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal flightLand record from its props unchanged without helper calls; the compiler computes touchdown contact, absorption pose, support settlement and recovery.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"takeoff, arc and land execute a continuous course jump and return standing"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts` composes `AutoMovieMotionHumanFlight.land` through `AutoMovieCompiler.motion.prepare`. The test currently fails because the prepared event list omits `"takeoff"` (containing only `"start"`).

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.takeoff

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares pushing off the bearing feet into a launch as a flightTakeoff operation carrying the authored pushing feet, launch, crouch depth, support give, arm swing and instants, emitting takeoff when the last foot leaves through the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal flightTakeoff record from its props without calling helpers; launch velocity, crouch pose, support give and takeoff timing are solved by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"takeoff, arc and land execute a continuous course jump and return standing"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts` composes `AutoMovieMotionHumanFlight.takeoff` through `AutoMovieCompiler.motion.prepare`. The test currently fails because the prepared event list omits `"takeoff"` (containing only `"start"`).

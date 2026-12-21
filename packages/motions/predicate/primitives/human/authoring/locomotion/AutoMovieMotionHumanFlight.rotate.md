# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.rotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a flight with somersaults or twists as a flight operation carrying the authored turns, held shape, launch, landing and instants, emitting closed, apex and opened cues through the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The straight option omits the held shape. A turning pose supplies its clinical joint angles directly. The compiler resolves rotation and the transitions into and out of that pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"straight and tucked somersaults invert at the apex and return to the launch site"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.test.ts` plays `AutoMovieMotionHumanFlight.rotate` through `AutoMovieCompiler.motion.prepare` and verifies inversion at apex and return to the launch site.

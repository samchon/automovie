# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.rock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a standing foot rocking its heel or forefoot about a fixation point through the authored angle and instants as a footPlant operation, leaving the rocker pose and contact to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It builds the rock's turn keyframes from the authored start, peak, hold end, end and angle and passes them to the local plant builder with zero fall; no height or rotation is solved here, and the compiler computes the rocking contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"rock raises the heel about the held ball"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts` plays `AutoMovieMotionHumanFoot.rock` through `AutoMovieCompiler.motion.prepare` and verifies the heel rises about the held ball.

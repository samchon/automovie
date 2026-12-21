# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pivot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a standing foot turning about its ball or heel through the authored yaw and heel rise and held to the action's end as a footPlant operation, leaving the turning pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It delegates to the local plant builder with turn keyframes built from the authored instants, yaw and heel, using literal zero fall and end values; no helper computes a rotation or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"pivot turns outward on the bearing point"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts` plays `AutoMovieMotionHumanFoot.pivot` through `AutoMovieCompiler.motion.prepare` and verifies outward rotation about the bearing point.

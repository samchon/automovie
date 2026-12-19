# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pivot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a standing foot turning about its ball or heel through the authored yaw and heel rise and held to the action's end as a footPlant operation, leaving the turning pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It delegates to the local plant builder with turn keyframes built from the authored instants, yaw and heel, using literal zero fall and end values; no helper computes a rotation or contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.pivot declares: It declares a standing foot turning about its ball or heel through the authored yaw and heel rise and held to the action's end as a footPlant operation, leaving the turning pose to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

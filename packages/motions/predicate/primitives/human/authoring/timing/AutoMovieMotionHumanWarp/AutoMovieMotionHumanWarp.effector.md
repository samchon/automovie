# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartWarpEffector declaration { type: "warpEffector", props } or prepares it through src/internal/motion-compiler/path/prepareWarpEffector.ts#prepareWarpEffector over the parts beneath the context.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.effector emits the literal warp declaration or calls the Motion compiler's prepareWarpEffector service with the phases and remaining props; the warp path and mask correction are computed only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWarp.effector declares or prepares an effector warp that lays the wrist path onto its target over the authored window. The public SDK test 'declares and prepares an effector warp that brings the wrist path onto its target' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts verifies the declaration, the prepared wrist path reaching the target and return behavior over the window.

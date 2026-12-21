# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the warpEffector declaration { type: "warpEffector", props }; the Motion compiler's warpEffector operation brings a hand or foot onto its target over the window when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.effector wraps the effector, target, window, frame and mode under the warpEffector tag; it reads no bone and solves no limb.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"effector declares world and root-frame limb warps that admit in motion programs"` in `packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts` verifies `AutoMovieMotionHumanWarp.effector` declares world-frame and root-frame limb warps and admits them through `AutoMovieCompiler.motion.program`.

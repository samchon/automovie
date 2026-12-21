# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the warpRoot declaration { type: "warpRoot", props }; the Motion compiler's warpRoot operation brings the root onto its target over the window when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.root wraps the target, window, mode and mask under the warpRoot tag; it reads no frame and displaces nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"root declares displace, skew and masked root warps that admit in motion programs"` in `packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts` verifies `AutoMovieMotionHumanWarp.root` declares displace, skew, and masked root warps and admits them through `AutoMovieCompiler.motion.program`.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartWarpEffector declaration { type: "warpEffector", props } or prepares it through src/internal/motion-compiler/path/prepareWarpEffector.ts#prepareWarpEffector over the parts beneath the context.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.effector emits the literal warp declaration or calls the Motion compiler's prepareWarpEffector service with the phases and remaining props; the warp path and mask correction are computed only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWarp.effector declares: Returns an IAutoMovieMotionHumanPartWarpEffector declaration { type: "warpEffector", props } or prepares it through src/internal/motion-compiler/path/prepareWarpEffector.ts#prepareWarpEffector over the parts beneath the context. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

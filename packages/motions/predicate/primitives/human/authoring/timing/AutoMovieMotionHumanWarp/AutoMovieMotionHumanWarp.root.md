# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartWarpRoot declaration { type: "warpRoot", props } or prepares it through src/internal/motion-compiler/path/prepareWarpRoot.ts#prepareWarpRoot over the parts beneath the context.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.root either constructs the literal root warp declaration or delegates the prepared form to the Motion compiler's prepareWarpRoot service; displacement, skew or scale correction is applied only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWarp.root declares: Returns an IAutoMovieMotionHumanPartWarpRoot declaration { type: "warpRoot", props } or prepares it through src/internal/motion-compiler/path/prepareWarpRoot.ts#prepareWarpRoot over the parts beneath the context. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartWarpRoot declaration { type: "warpRoot", props } or prepares it through src/internal/motion-compiler/path/prepareWarpRoot.ts#prepareWarpRoot over the parts beneath the context.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanWarp.root either constructs the literal root warp declaration or delegates the prepared form to the Motion compiler's prepareWarpRoot service; displacement, skew or scale correction is applied only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWarp.root declares or prepares a root warp that lands the root on its target over the authored window. The public SDK test 'declares and prepares a root warp that lands the root on its target over the window' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts verifies the declaration, root travel toward the target and the prepared end position.

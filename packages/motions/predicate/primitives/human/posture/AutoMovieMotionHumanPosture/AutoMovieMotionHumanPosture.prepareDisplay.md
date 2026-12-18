# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareDisplay

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares the displayed-pose reader for a body and optional base through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the display query; the Motion compiler clamps joints and refits planted limbs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPosture.prepareDisplay returns the compiler's display reader from AutoMovieMotionPoseCompiler.compile, where the two-bone fits, range clamp and planted-limb refit run; no pose solve is performed in this primitive.

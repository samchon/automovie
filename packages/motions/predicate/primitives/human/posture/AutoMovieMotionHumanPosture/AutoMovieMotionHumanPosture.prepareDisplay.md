# src/primitives/human/posture/AutoMovieMotionHumanPosture.ts#AutoMovieMotionHumanPosture.prepareDisplay

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares the displayed-pose reader for a body and optional base through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the display query; the Motion compiler clamps joints and refits planted limbs.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPosture.prepareDisplay returns the compiler's display reader from AutoMovieMotionPoseCompiler.compile, where the two-bone fits, range clamp and planted-limb refit run; no pose solve is performed in this primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPosture.prepareDisplay declares: Motion playback reader. Prepares the displayed-pose reader for a body and optional base through src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler.compile for the display query; the Motion compiler clamps joints and refits planted limbs. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("trace commands prepared in a context", "A swipe puts the index pad on the screen", "A held tool"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts ("everyday kneeling rows plan", "Each kneeling row bears on its knee and keeps its own hold and ending", "kneelBriefly ends on both feet at every skill") exercises this behavior through the public SDK and checks the compiled result.

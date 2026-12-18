# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys root-channel declaration or prepares it through src/internal/motion-compiler/composition/preparePoseRoot.ts#preparePoseRoot; the Motion compiler fits the rigid root and attitude path.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.root emits only the root-channel poseKeys declaration for composition or delegates the prepared form to the Motion compiler's preparePoseRoot service; no interpolation or velocity check happens here.

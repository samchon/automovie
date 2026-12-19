# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartAdd declaration { type: "add", props } or prepares it through src/internal/motion-compiler/composition/preparePoseAdd.ts#preparePoseAdd; the Motion compiler applies the added clinical angles with minimum-jerk ramps.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.add either builds the literal add operation for composition or delegates to the Motion compiler's preparePoseAdd service; it computes no angle blending, ramp or skill draw itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPose.add declares adding clinical joint angles over the posture before it through a window of a prepared clock. The public SDK tests in packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("added wrist angles reach the requested clinical value while the body holds", "added ankle angles reach the requested clinical value while the body holds") compile the part and check the displayed wrist flexion and abduction and ankle flexion through the public SDK.

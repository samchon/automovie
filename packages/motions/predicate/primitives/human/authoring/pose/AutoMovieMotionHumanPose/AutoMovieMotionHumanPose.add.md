# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartAdd declaration { type: "add", props } or prepares it through src/internal/motion-compiler/composition/preparePoseAdd.ts#preparePoseAdd; the Motion compiler applies the added clinical angles with minimum-jerk ramps.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.add either builds the literal add operation for composition or delegates to the Motion compiler's preparePoseAdd service; it computes no angle blending, ramp or skill draw itself.

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns either a support or poseKeys declaration from its local declareExercise mapping, or prepares that declaration through src/internal/motion-compiler/support/prepareBaseSupport.ts#prepareBaseSupport or src/internal/motion-compiler/composition/preparePoseKeys.ts#preparePoseKeys.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.exercise chooses support versus key declarations by inspecting the authored keys and passes the result to the Motion compiler's support or pose-key service; it solves no posture or support fit here.

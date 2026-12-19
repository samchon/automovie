# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns either a support or poseKeys declaration from its local declareExercise mapping, or prepares that declaration through src/internal/motion-compiler/support/prepareBaseSupport.ts#prepareBaseSupport or src/internal/motion-compiler/composition/preparePoseKeys.ts#preparePoseKeys.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.exercise chooses support versus key declarations by inspecting the authored keys and passes the result to the Motion compiler's support or pose-key service; it solves no posture or support fit here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.exercise declares: Returns either a support or poseKeys declaration from its local declareExercise mapping, or prepares that declaration through src/internal/motion-compiler/support/prepareBaseSupport.ts#prepareBaseSupport or The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("a planted foot stays on its goal while the root is lowered to reach it", "the hip reader puts both hip joints where the resolved posture shows them", "a carried posture turns and moves with its frame, its heading included") exercises this behavior through the public SDK and checks the compiled result.

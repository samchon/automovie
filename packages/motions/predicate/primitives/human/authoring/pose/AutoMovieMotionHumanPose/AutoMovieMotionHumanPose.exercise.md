# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a support declaration when the exercise names bearing contacts and a poseKeys declaration otherwise; the Motion compiler's support or poseKeys operation fits the shapes when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.exercise chooses the support or poseKeys tag by whether support is given and states each shape as a key over the entry root with its lift; it solves no posture or support fit and scales no lift.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.exercise poses an exercise by shapes stated in joints and lift. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("exercise declares shapes stated by joints and lift as keys over the entry root, raised by the lift") asserts shapes without support declare poseKeys, compiles shapes lifted 0, 0.1 and 0.2 and asserts the root at the second shape's instant stays at the entry height for lift 0 and rises by 0.1 and 0.2 of the body's stature, within the film site tolerance, and asserts shapes with bearing contacts declare support.

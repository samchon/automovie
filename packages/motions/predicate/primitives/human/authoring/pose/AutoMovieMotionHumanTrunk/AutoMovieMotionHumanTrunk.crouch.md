# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkCrouch declaration { type: "trunkCrouch", props }; the Motion compiler's trunkCrouch operation lowers the hips into bent knees over planted feet when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.crouch wraps the depth, pitch and instants under the trunkCrouch tag; it solves no leg and checks no depth.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.crouch sinks the hips into bent knees. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("crouch sinks the hips into bent knees by the authored depth and pitch") compiles a 70 degree knee crouch with a 20 degree pitch and asserts the hips drop more than 5 cm, the left knee bends past 50 degrees, both feet stay within 1 mm, the root moves more than 5 cm and returns at the end, a 35 degree crouch leaves the hips more than 3 cm higher, and a depth of -10 degrees is refused on depth.degrees.

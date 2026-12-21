# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkCrouch declaration { type: "trunkCrouch", props }; the Motion compiler's trunkCrouch operation lowers the hips into bent knees over planted feet when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.crouch wraps the depth, pitch and instants under the trunkCrouch tag; it solves no leg and checks no depth.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"lean, bow, turn and crouch hold their peak over stationary feet and recover"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts` plays `AutoMovieMotionHumanTrunk.crouch` through `AutoMovieCompiler.motion.prepare`, verifying peak trunk motion over stationary feet and recovery.

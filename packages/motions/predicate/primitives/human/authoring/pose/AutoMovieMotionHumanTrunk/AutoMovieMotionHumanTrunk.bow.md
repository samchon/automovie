# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkLean declaration of a forward hinge from the hips with an optional back shift; the Motion compiler's trunkLean operation fits the trunk and keeps the feet when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.bow names the forward heading and the hips share over the caller's angle, back shift and instants; it solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"lean, bow, turn and crouch hold their peak over stationary feet and recover"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts` plays `AutoMovieMotionHumanTrunk.bow` through `AutoMovieCompiler.motion.prepare`, verifying peak trunk motion over stationary feet and recovery.

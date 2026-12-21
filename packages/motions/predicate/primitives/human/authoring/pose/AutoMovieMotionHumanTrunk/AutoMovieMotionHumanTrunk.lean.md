# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkLean declaration { type: "trunkLean", props }; the Motion compiler's trunkLean operation hinges or shifts the trunk, or leans just enough for its within goals, when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.lean wraps the direction, angle, shift, share and within goals under the trunkLean tag; it solves no hinge and checks no goal.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"lean, bow, turn and crouch hold their peak over stationary feet and recover"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts` plays `AutoMovieMotionHumanTrunk.lean` through `AutoMovieCompiler.motion.prepare`, verifying peak trunk motion over stationary feet and recovery.

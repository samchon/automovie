# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkTurn declaration { type: "trunkTurn", props }; the Motion compiler's trunkTurn operation shares the twist over the spine, neck and head when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.turn wraps the yaw, righting and instants under the trunkTurn tag; it shares no twist and checks no range.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"lean, bow, turn and crouch hold their peak over stationary feet and recover"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts` plays `AutoMovieMotionHumanTrunk.turn` through `AutoMovieCompiler.motion.prepare`, verifying peak trunk motion over stationary feet and recovery.

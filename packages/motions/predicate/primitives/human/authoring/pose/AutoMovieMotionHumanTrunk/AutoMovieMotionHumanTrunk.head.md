# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the `trunkHead` declaration `{ type: "trunkHead", props }`; the Motion compiler's `trunkHead` operation brings a head point to its goal through the trunk and neck during preparation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.head wraps the goal and instants under the trunkHead tag; it reads no region and solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"lean, bow, turn and crouch hold their peak over stationary feet and recover"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts` constructs `AutoMovieMotionHumanTrunk.head` alongside the trunk primitives and admits it through `AutoMovieCompiler.motion.program`. Played head-point reaching and invalid-effector refusal are not separately asserted by this unit test.

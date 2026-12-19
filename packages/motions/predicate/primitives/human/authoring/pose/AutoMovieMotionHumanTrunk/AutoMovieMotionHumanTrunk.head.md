# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkHead declaration { type: "trunkHead", props }; the Motion compiler's trunkHead operation brings a head point to its goal through the trunk and neck when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.head wraps the goal and instants under the trunkHead tag; it reads no region and solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.head brings a point of the head to a goal. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("head brings the authored head point to a world goal and refuses another effector") compiles a mouth goal 2 cm up, 2 cm across and 7 cm ahead of the standing mouth and asserts the shown mouth is within 5 cm of it at the goal's instant with the root back at the end, and that a palm effector is refused on goal.effector.

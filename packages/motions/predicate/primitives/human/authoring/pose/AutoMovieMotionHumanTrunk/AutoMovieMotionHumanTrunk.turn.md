# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkTurn declaration { type: "trunkTurn", props }; the Motion compiler's trunkTurn operation shares the twist over the spine, neck and head when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.turn wraps the yaw, righting and instants under the trunkTurn tag; it shares no twist and checks no range.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.turn twists the trunk about its long axis. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("turn twists the spine, keeps the head facing with righting, and refuses an excessive yaw") asserts a 30 degree yaw sums to 30 degrees, within 1, of twist over spine, chest, neck and head at the peak from none at the entry, with the root back at the end; -30 degrees gives -30; righting leaves the head at least 5 degrees further from the full 30; and a 150 degree yaw is refused on by.degrees.

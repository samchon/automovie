# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkLean declaration { type: "trunkLean", props }; the Motion compiler's trunkLean operation hinges or shifts the trunk, or leans just enough for its within goals, when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.lean wraps the direction, angle, shift, share and within goals under the trunkLean tag; it solves no hinge and checks no goal.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.lean leans or shifts the trunk toward a direction. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("lean accepts a direction and positive angle, shifts or leans, and refuses malformed input") asserts a 15 degree forward lean carries the head more than 3 cm further ahead of the hips with both feet within 1 mm and the root back at the end, toward azimuth 90 carries the head more than 3 cm to +X while its reach changes less than 2 cm, a 0.08 m shift moves the hips more than 3 cm forward, and a second compile gives the same peak posture. "lean is refused through the compiler without a direction, without an angle or shift, and for a negative angle" asserts the axes toward, angle and angle; and "lean within leans just enough to keep a hand goal in reach, and is refused for a goal no hinge can serve" asserts a palm goal leans the head more than 2 cm further forward and returns the root, and a sole goal is refused with an axis ending in effector.

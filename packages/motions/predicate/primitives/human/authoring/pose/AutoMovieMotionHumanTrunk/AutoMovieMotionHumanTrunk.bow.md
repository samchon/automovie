# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the trunkLean declaration of a forward hinge from the hips with an optional back shift; the Motion compiler's trunkLean operation fits the trunk and keeps the feet when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.bow names the forward heading and the hips share over the caller's angle, back shift and instants; it solves no pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.bow bows forward from the hips and recovers. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("bow pitches the trunk forward from the hips with the authored back shift and recovers") compiles a 25 degree bow with a 0.05 m back shift and asserts at the peak the head is more than 5 cm further ahead of the hips and more than 2 cm lower, the left foot stays put, and at the end the root and within 1 cm the head are back; the hips sit more than 2 cm further back than in a bow without the shift; and the same props give an equal declaration.

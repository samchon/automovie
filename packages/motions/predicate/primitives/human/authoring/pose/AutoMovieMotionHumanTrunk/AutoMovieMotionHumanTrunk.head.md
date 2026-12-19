# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartTrunkHead declaration { type: "trunkHead", props } with the authored head point contact and instants; the Motion compiler places the head on its goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.head constructs only that literal trunkHead declaration from props and calls no helper or head placement calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.head declares: Returns a trunkHead declaration bringing the authored head effector point to a world goal over a phase clock and refuses other effectors. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("head brings the authored head point to a world goal and refuses another effector") compiles a trunkHead targeting the mouth to a nearby world point, checks the displayed mouth reaches within 5 cm at the peak and the root recovers by the end, and checks a hand effector refuses at parameter goal.effector.

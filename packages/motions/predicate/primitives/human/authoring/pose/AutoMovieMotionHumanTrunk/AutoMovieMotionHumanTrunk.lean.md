# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkLean declaration { type: "trunkLean", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkLean.ts#prepareTrunkLean; the Motion compiler leans the trunk over planted feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.lean either emits the literal trunkLean declaration or forwards to the Motion compiler's prepareTrunkLean service; lean angles and within-reach goals are evaluated only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.lean declares: Returns a prepared trunk lean or shift from the authored direction, positive angle or shift and share on a phase clock, refusing malformed input. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("lean accepts a direction and positive angle, shifts or leans, and refuses malformed input") prepares lean toward a heading with angle 15 and hips share, checks the head moves forward while the root recovers, checks an authored shift moves the hips forward, repeats tracks identically, and checks missing toward, missing angle and negative angle refuse as parameter findings at toward and angle.

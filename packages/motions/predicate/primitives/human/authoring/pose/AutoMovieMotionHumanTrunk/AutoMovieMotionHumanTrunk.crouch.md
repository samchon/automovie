# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkCrouch declaration { type: "trunkCrouch", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkCrouch.ts#prepareTrunkCrouch; the Motion compiler fits the crouch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.crouch either emits the literal trunkCrouch declaration or delegates the prepared occurrence to the Motion compiler's prepareTrunkCrouch service; knee depth and hip lowering are solved only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.crouch declares: Prepares a knee-driven crouch with the authored depth and pitch over a phase clock, refusing negative depth. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts ("crouch sinks the hips into bent knees by the authored depth and pitch") prepares a 70-degree knee crouch with pitch 20, evaluates bones and checks the hips drop more than 0.05 m, knee angles exceed 50 degrees, the root recovers and moves during the crouch, a 35-degree crouch leaves hips higher by more than 0.03 m, and negative depth refuses at parameter depth.degrees.

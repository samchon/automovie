# src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartTrunkCrouch declaration { type: "trunkCrouch", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkCrouch.ts#prepareTrunkCrouch; the Motion compiler fits the crouch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrunk.crouch either emits the literal trunkCrouch declaration or delegates the prepared occurrence to the Motion compiler's prepareTrunkCrouch service; knee depth and hip lowering are solved only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrunk.crouch declares: Returns an IAutoMovieMotionHumanPartTrunkCrouch declaration { type: "trunkCrouch", props } or prepares it through src/internal/motion-compiler/reach/trunk/prepareTrunkCrouch.ts#prepareTrunkCrouch; the Motion compiler fits the crouch. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

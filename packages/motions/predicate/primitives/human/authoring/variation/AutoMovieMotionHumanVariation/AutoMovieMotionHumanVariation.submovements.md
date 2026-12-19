# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.submovements

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Splits an aimed movement into submovements at the occurrence's skill through src/internal/motion-compiler/variation/varySubmovements.ts#varySubmovements and returns the compiler's movement or refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.submovements delegates directly to the Motion compiler's varySubmovements service and performs no submovement decomposition or scatter calculation itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.submovements splits an aimed movement into ordered submovements at the occurrence's skill. The public SDK test 'splits an aimed movement into ordered submovements that start at zero, end at one and refuse invalid inputs' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies ordered boundaries starting at zero and ending at one, deterministic replay and refusals of invalid inputs.

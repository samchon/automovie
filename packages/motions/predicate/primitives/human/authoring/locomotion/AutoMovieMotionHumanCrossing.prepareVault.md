# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a step vault over a named fixture on a clock as long as the crossing, declaring support contacts for palm and feet and phases for planting, palm bearing, step bearing and landing beyond the top for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls declareStepVault, which only lays out literal contact targets, posture keys and operation-length phases using authored shares and provisional constants; no pose, clearance or contact position is computed there, and the compiler resolves the vault.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCrossing.prepareVault declares: It returns a step vault over a named fixture on a clock as long as the crossing, declaring support contacts for palm and feet and phases for planting, palm bearing, step bearing and landing beyond the top for the Motion compiler to solve. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

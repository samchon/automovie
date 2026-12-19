# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartJointLimits declaration { type: "jointLimits", props } or, with a context, prepares it through src/internal/motion-compiler/coupled/prepareJointLimits.ts#prepareJointLimits after src/internal/motion-compiler/coupled/hatchJointLimits.ts#hatchJointLimits; the Motion compiler validates and applies narrowed ranges.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.narrow calls the Motion compiler's hatchJointLimits and prepareJointLimits services for prepared occurrences, or builds the literal jointLimits declaration for composition; it never compares or clamps joint values itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.narrow declares: Returns an IAutoMovieMotionHumanPartJointLimits declaration { type: "jointLimits", props } or, with a context, prepares it through src/internal/motion-compiler/coupled/prepareJointLimits.ts#prepareJointLimits after The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

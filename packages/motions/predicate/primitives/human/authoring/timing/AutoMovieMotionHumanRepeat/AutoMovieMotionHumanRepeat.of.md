# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartOf declaration { type: "of", props } or prepares the repeated stroke through src/internal/motion-compiler/timing/prepareRepeatedStroke.ts#prepareRepeatedStroke for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.of either builds the literal of-operation or delegates the prepared form to the Motion compiler's prepareRepeatedStroke service, leaving envelope, cycle and event timing to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.of declares: Returns an IAutoMovieMotionHumanPartOf declaration { type: "of", props } or prepares the repeated stroke through src/internal/motion-compiler/timing/prepareRepeatedStroke.ts#prepareRepeatedStroke for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

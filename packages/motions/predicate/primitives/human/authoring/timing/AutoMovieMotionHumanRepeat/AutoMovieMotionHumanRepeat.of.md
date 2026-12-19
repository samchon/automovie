# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartOf declaration { type: "of", props } or prepares the repeated stroke through src/internal/motion-compiler/timing/prepareRepeatedStroke.ts#prepareRepeatedStroke for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.of either builds the literal of-operation or delegates the prepared form to the Motion compiler's prepareRepeatedStroke service, leaving envelope, cycle and event timing to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.of declares a repeated stroke part or prepares numbered strokes and decisive events on the occurrence clock. The public SDK test 'declares and prepares a repeated joint swing with numbered decisive events' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts verifies the declared and prepared turn events, their ordering, joint motion between them, deterministic replay, and refusals for reversed windows and zero count.

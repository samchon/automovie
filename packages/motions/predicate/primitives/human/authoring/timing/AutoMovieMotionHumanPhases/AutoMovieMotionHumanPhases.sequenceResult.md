# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.sequenceResult

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the literal sequence timing declaration { type: "sequence", props } or prepares the clock through src/internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult.ts#prepareAuthoredHumanPhaseSequenceResult, the compiler-owned timing path used by resolveHumanCompositionTiming.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.sequenceResult either emits the declared sequence wrapper or calls prepareAuthoredHumanPhaseSequenceResult, whose phase timing, manner and alias helpers are the Motion compiler's composition timing engine; the primitive itself calculates no instant.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.sequenceResult declares: Returns the literal sequence timing declaration { type: "sequence", props } or prepares the clock through src/internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult.ts#prepareAuthoredHumanPhaseSequenceResult, the compiler-owned timing path used by The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("trace commands prepared in a context", "A swipe puts the index pad on the screen", "A held tool") exercises this behavior through the public SDK and checks the compiled result.

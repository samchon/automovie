# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.gesture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared communicative gesture from src/internal/everyday/everydayGesture.ts#everydayGesture for the gesture kind, hand, effort, repetitions, hold and optional target, composing gesture primitives for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.gesture calls everydayGesture, which combines AutoMovieMotionHumanGesture.prepareStroke operations with a standing or carried base declaration; the Motion compiler solves the gesture and carrier interaction.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.gesture declares: Returns the prepared communicative gesture from src/internal/everyday/everydayGesture.ts#everydayGesture for the gesture kind, hand, effort, repetitions, hold and optional target, composing gesture primitives for the compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/gestureFeatures.ts ("gesture"); packages/motions/src/executable/cases/feature/medalFeatures.ts ("medal-over-head", "bow", "award") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

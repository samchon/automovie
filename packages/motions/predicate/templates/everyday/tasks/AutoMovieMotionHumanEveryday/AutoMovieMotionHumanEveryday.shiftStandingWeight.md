# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.shiftStandingWeight

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared lateral weight shift from src/internal/everyday/everydayShiftStandingWeight.ts#everydayShiftStandingWeight for the authored distance, hold and return timing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.shiftStandingWeight delegates to everydayShiftStandingWeight, which emits the shift, hold and return declarations and cited standing data; the Motion compiler fits the feet-planted motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.shiftStandingWeight declares: Returns the prepared lateral weight shift from src/internal/everyday/everydayShiftStandingWeight.ts#everydayShiftStandingWeight for the authored distance, hold and return timing. The public SDK feature cases in packages/motions/src/executable/cases/feature/everydayFeatures.ts ("shift", "tilt") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

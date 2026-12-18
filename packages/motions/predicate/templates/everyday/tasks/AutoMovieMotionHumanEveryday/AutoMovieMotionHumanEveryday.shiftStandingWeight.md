# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.shiftStandingWeight

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared lateral weight shift from src/internal/everyday/everydayShiftStandingWeight.ts#everydayShiftStandingWeight for the authored distance, hold and return timing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.shiftStandingWeight delegates to everydayShiftStandingWeight, which emits the shift, hold and return declarations and cited standing data; the Motion compiler fits the feet-planted motion.

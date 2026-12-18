# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelBriefly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the one-second kneel-and-rise row from src/internal/standing-transitions/standingTransitionsKneelBriefly.ts#standingTransitionsKneelBriefly, composing AutoMovieMotionHumanEveryday.kneel with the authored knee placement and style.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.kneelBriefly delegates to standingTransitionsKneelBriefly, which selects the returning kneel row parameters; the existing kneel template and Motion compiler declare and solve the kneel.

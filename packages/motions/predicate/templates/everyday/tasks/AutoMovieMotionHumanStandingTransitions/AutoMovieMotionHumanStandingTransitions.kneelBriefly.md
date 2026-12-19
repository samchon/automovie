# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelBriefly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the one-second kneel-and-rise row from src/internal/standing-transitions/standingTransitionsKneelBriefly.ts#standingTransitionsKneelBriefly, composing AutoMovieMotionHumanEveryday.kneel with the authored knee placement and style.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.kneelBriefly delegates to standingTransitionsKneelBriefly, which selects the returning kneel row parameters; the existing kneel template and Motion compiler declare and solve the kneel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStandingTransitions.kneelBriefly declares: Returns the one-second kneel-and-rise row from src/internal/standing-transitions/standingTransitionsKneelBriefly.ts#standingTransitionsKneelBriefly, composing AutoMovieMotionHumanEveryday.kneel with the authored knee placement and style. The public SDK feature cases in packages/motions/src/executable/cases/feature/mannerFeatures.ts ("cross", "genuflect", "kneel"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts ("everyday kneeling rows plan", "Each kneeling row bears on its knee and keeps its own hold and ending", "kneelBriefly ends on both feet at every skill") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

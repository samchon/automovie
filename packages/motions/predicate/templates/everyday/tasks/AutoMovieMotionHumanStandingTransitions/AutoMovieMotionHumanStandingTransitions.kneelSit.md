# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the heels-seated kneel row from src/internal/standing-transitions/standingTransitionsKneelSit.ts#standingTransitionsKneelSit, composing AutoMovieMotionHumanEveryday.kneel with the authored leading knee, placement and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.kneelSit calls standingTransitionsKneelSit, which only selects and forwards the kneel row parameters to the kneel template before the Motion compiler solves the posture.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanStandingTransitions.kneelSit declares kneeling on both knees, sitting back on the heels and holding for three seconds as the heels-seated row of AutoMovieMotionHumanEveryday.kneel. The public SDK test in packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts ("Each kneeling row bears on its knee and keeps its own hold and ending") compiles the kneelSit row and checks its seatOnHeels bearing, hold and ending through the public SDK.

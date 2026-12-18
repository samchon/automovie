# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes guarded stepping, turning or lead change with shuffle phases, guard holds and free-hand custody; the compiler solves the footfalls and guard.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playStep, which splits authored turn by count, writes literal phase shares and count loops, and declares free-hand guard holds without computing geometry.

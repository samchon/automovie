# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes guarded stepping, turning or lead change with shuffle phases, guard holds and free-hand custody; the compiler solves the footfalls and guard.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playStep, which splits authored turn by count, writes literal phase shares and count loops, and declares free-hand guard holds without computing geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.step: Composes guarded stepping, turning or lead change with shuffle phases, guard holds and free-hand custody; the compiler solves the footfalls and guard. The feature cases `strike-step-one` and `strike-step-two` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` step forward once and twice with a 0.3 m length, and require each sole to move 0.3 m and 0.6 m across the floor over the film, within the site tolerance, so each step moves both feet by its length.

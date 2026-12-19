# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.racket

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a racket or volleyball stroke, an implement address or a split step by dispatching to its court stroke template; the compiler solves the chosen action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects among playImplementAddress, playSplitStep and playCourtStroke using param shape and kind, attaching the literal family racket and forwarding fields without computing motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.racket: Composes a racket or volleyball stroke, an implement address or a split step by dispatching to its court stroke template; the compiler solves the chosen action. It promises each named court stroke as a stroke that swings the hand through its contact and ends standing. The feature cases `sport-racket-<stroke>` in `packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts`, one for each of tennisServe, tennisForehand, tennisBackhand, tennisVolley, badmintonLunge, badmintonClear, tableTennisTopspin, squashDrive and padelGlassReturn, require `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax` in that order, the right hand moving by more than the site tolerance from `strokeStart` to `stroke`, and a standing end.

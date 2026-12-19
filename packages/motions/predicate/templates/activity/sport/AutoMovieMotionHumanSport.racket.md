# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.racket

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a racket or volleyball stroke, an implement address or a split step by dispatching to its court stroke template; the compiler solves the chosen action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects among playImplementAddress, playSplitStep and playCourtStroke using param shape and kind, attaching the literal family racket and forwarding fields without computing motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.racket: Composes a racket or volleyball stroke, an implement address or a split step by dispatching to its court stroke template; the compiler solves the chosen action. The concrete case `sport-golf-drive` in `packages/motions/src/executable/cases/feature/golfFeatures.ts` exercises `AutoMovieMotionHumanSport.racket` through the public motion composition.

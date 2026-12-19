# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.racket

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a racket or volleyball stroke, an implement address or a split step by dispatching to its court stroke template; the compiler solves the chosen action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects among playImplementAddress, playSplitStep and playCourtStroke using param shape and kind, attaching the literal family racket and forwarding fields without computing motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.racket` keeps its promise: Composes a racket or volleyball stroke, an implement address or a split step by dispatching to its court stroke template; the compiler solves the chosen action. The SDK test coverage in `packages/motions/src/executable/cases/feature/golfFeatures.ts` (sport-golf-putt) and `packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts` (sport-racket-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

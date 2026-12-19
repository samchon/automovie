# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.hammerTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the hammer throw's successive turning supports, foot pivots, trunk weight shifts and optional held-hammer carry and release; the compiler solves the turns and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHammerTurn, which maps the authored turn list into literal heel, ball, plant and support cue names and phase durations, plus grip and launch records, without computing the turn path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.hammerTurn` keeps its promise: Composes the hammer throw's successive turning supports, foot pivots, trunk weight shifts and optional held-hammer carry and release; the compiler solves the turns and release. The namespace SDK cases in `packages/motions/src/executable/cases/feature/golfFeatures.ts` (sport-golf-putt) and `packages/motions/src/executable/cases/feature/relayFeatures.ts` (relayFeatures) and `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-step-vault, sport-sliding-tackle, sport-baseball-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

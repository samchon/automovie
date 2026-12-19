# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.hammerTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the hammer throw's successive turning supports, foot pivots, trunk weight shifts and optional held-hammer carry and release; the compiler solves the turns and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHammerTurn, which maps the authored turn list into literal heel, ball, plant and support cue names and phase durations, plus grip and launch records, without computing the turn path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.hammerTurn: Composes the hammer throw's successive turning supports, foot pivots, trunk weight shifts and optional held-hammer carry and release; the compiler solves the turns and release. It promises each turn bearing on its authored marks in order: the pivot heel, then the pivot ball, then the other sole's plant, ending standing. The feature case `sport-hammer-turn` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` turns once on the left foot over marks laid from the body's own feet at rest, and requires `windup`, `heel`, `ball1`, `plant1` and `turn1` in that order, the left heel on its mark at `heel`, the left ball on its mark at `ball1`, the right sole on its mark at `plant1`, and a standing end.

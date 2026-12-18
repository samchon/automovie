# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.hammerTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the hammer throw's successive turning supports, foot pivots, trunk weight shifts and optional held-hammer carry and release; the compiler solves the turns and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHammerTurn, which maps the authored turn list into literal heel, ball, plant and support cue names and phase durations, plus grip and launch records, without computing the turn path.

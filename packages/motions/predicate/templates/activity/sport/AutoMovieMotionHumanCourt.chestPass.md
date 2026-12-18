# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the planted two-hand chest pass with ready, stroke, follow-through and recovery phases and a launched target; the compiler solves the hands, body and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtRelease with literal timing values, the cited chest-pass key table, hand target builders and aim default 0.42 s, without computing the push or flight.

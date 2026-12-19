# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes repeated bounce pushes with palm ride goals, release rebounds and a final held phase over an optional walk or run; the compiler solves the ball, hand and bounce timing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playDribble, which generates literal push and release cue names and phase durations from authored count, period and contact, plus palm offset arithmetic from authored values, without simulating the bounce.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.dribble: Composes repeated bounce pushes with palm ride goals, release rebounds and a final held phase over an optional walk or run; the compiler solves the ball, hand and bounce timing. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court dribble prepares the authored bounces with a held ball") exercises `AutoMovieMotionHumanCourt.dribble` directly and asserts that court dribble prepares the authored bounces with a held ball.

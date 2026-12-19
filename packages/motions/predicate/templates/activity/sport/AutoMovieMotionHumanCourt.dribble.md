# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes repeated bounce pushes with palm ride goals, release rebounds and a final held phase over an optional walk or run; the compiler solves the ball, hand and bounce timing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playDribble, which generates literal push and release cue names and phase durations from authored count, period and contact, plus palm offset arithmetic from authored values, without simulating the bounce.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.dribble: Composes repeated bounce pushes with palm ride goals, release rebounds and a final held phase over an optional walk or run; the compiler solves the ball, hand and bounce timing. It promises each push riding the ball down by the stroke before letting it go, the floor returning it to the palm for the next push, and the hand holding the last rebound. The feature case `court-dribble` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` dribbles the ball held in the right hand twice with a 0.8 s period, 0.3 s contact and 0.2 m stroke and requires `push1`, `release1`, `push2`, `release2` and `held` in that order, the right hand on the ball at `push1`, `push2` and `held`, the ball's centre falling 0.2 m within the site tolerance from `push1` to `release1`, and each sole within the slip tolerance of where it stood.

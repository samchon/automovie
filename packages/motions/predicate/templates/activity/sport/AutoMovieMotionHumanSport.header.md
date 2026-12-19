# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.header

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes trunk hinge and head drive through the ball toward the target with a ball deflection effect; the compiler solves the heading contact and body balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHeader, which writes literal phase durations, a facing vector and ballBack/ballLine target helpers with a sendBall request from authored params, without computing head or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.header: Composes trunk hinge and head drive through the ball toward the target with a ball deflection effect; the compiler solves the heading contact and body balance. The concrete case `ball-header` in `packages/motions/src/executable/cases/ballStrikeCases.ts` exercises `AutoMovieMotionHumanSport.header` through the public motion composition.

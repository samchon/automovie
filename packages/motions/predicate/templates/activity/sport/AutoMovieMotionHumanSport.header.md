# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.header

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes trunk hinge and head drive through the ball toward the target with a ball deflection effect; the compiler solves the heading contact and body balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHeader, which writes literal phase durations, a facing vector and ballBack/ballLine target helpers with a sendBall request from authored params, without computing head or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.header: Composes trunk hinge and head drive through the ball toward the target with a ball deflection effect; the compiler solves the heading contact and body balance. It promises a forehead that meets the ball at the stroke and launches it toward the target at the authored speed. The capture case `ball-header` in `packages/motions/src/executable/cases/ballStrikeCases.ts` heads a football hanging 0.25 m before the head 0.4 s in toward a point 8 m ahead at 8 m/s and requires the forehead within 15 mm of the ball's surface at `stroke`, the ball's centre travelling 8 m/s times 0.1 s along the level line in the 0.1 s after the contact within 10 mm, the support foot slipping at most 5 mm and no range-of-motion overshoot.

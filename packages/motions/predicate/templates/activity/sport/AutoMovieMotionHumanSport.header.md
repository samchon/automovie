# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.header

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes trunk hinge and head drive through the ball toward the target with a ball deflection effect; the compiler solves the heading contact and body balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHeader, which writes literal phase durations, a facing vector and ballBack/ballLine target helpers with a sendBall request from authored params, without computing head or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.header` keeps its promise: Composes trunk hinge and head drive through the ball toward the target with a ball deflection effect; the compiler solves the heading contact and body balance. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts` (sport-header) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

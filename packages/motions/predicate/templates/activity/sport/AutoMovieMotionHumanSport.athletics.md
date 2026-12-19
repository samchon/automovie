# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.athletics

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouch, set, gun and optional drive phases with block support bearings, hand shapes, trunk lean and rear-leg recovery; the compiler solves the start and drive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playSprintStart, which writes literal crouch half share, split drive phases, cited angle ranges and block or line proportional targets from authored params, without computing the sprint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.athletics` keeps its promise: Composes the crouch, set, gun and optional drive phases with block support bearings, hand shapes, trunk lean and rear-leg recovery; the compiler solves the start and drive. The SDK test coverage in `packages/motions/src/executable/cases/feature/relayFeatures.ts` (relayFeatures) and `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-sprint-start) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

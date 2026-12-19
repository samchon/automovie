# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.athletics

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouch, set, gun and optional drive phases with block support bearings, hand shapes, trunk lean and rear-leg recovery; the compiler solves the start and drive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playSprintStart, which writes literal crouch half share, split drive phases, cited angle ranges and block or line proportional targets from authored params, without computing the sprint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.athletics: Composes the crouch, set, gun and optional drive phases with block support bearings, hand shapes, trunk lean and rear-leg recovery; the compiler solves the start and drive. The concrete case `athletics-set` in `packages/motions/src/executable/cases/athleticsCases.ts` exercises `AutoMovieMotionHumanSport.athletics` through the public motion composition.

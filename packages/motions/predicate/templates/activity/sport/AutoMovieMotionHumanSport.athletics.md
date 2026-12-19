# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.athletics

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouch, set, gun and optional drive phases with block support bearings, hand shapes, trunk lean and rear-leg recovery; the compiler solves the start and drive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playSprintStart, which writes literal crouch half share, split drive phases, cited angle ranges and block or line proportional targets from authored params, without computing the sprint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.athletics: Composes the crouch, set, gun and optional drive phases with block support bearings, hand shapes, trunk lean and rear-leg recovery; the compiler solves the start and drive. It promises a block start that settles on the marks, rises into set on the hands and drives off at the gun. The feature case `sport-sprint-start` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` starts with the left foot in front, a 1 s hold and a 0.35 s drive and requires `onYourMarks`, `set`, `gun`, `release`, `rearBlockOff` and `blockExit` in that order, both hands in contact at `set` and off the ground at `blockExit`, the hips rising by more than the site tolerance from `onYourMarks` to `set`, and moving along the floor by more than it from `gun` to `blockExit`.

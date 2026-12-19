# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the side-on trunk turn, gaze at target, aimed bow reach and string slide grip through the layered action; the compiler solves the raise and draw.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase durations with default draw one and hold 0.5, plus proportional sight-line targets and grip-drive travel or anchor distance from authored values, without computing bow deformation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanArchery.drawBow: Composes the side-on trunk turn, gaze at target, aimed bow reach and string slide grip through the layered action; the compiler solves the raise and draw. The concrete case `archery-draw` in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` exercises `AutoMovieMotionHumanArchery.drawBow` through the public motion composition.

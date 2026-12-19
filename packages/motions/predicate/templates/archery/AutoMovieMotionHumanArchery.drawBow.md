# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the side-on trunk turn, gaze at target, aimed bow reach and string slide grip through the layered action; the compiler solves the raise and draw.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase durations with default draw one and hold 0.5, plus proportional sight-line targets and grip-drive travel or anchor distance from authored values, without computing bow deformation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanArchery.drawBow: Composes the side-on trunk turn, gaze at target, aimed bow reach and string slide grip through the layered action; the compiler solves the raise and draw. The feature case `archery-draw` in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` has an archer stand, take a horse bow by its grip in the left hand, take a 0.78 m arrow with `quiverDraw`, `nock` it and `drawBow`. It requires the right hand's `gripRight` socket to meet the bow's `string` site within the shared site tolerance at `drawn`, and `draw` to come no later than `drawn`. It does not read the draw length or the line of aim.

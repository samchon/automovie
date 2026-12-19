# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes grabbing the holstered firearm grip and lifting it clear through the handling template's pick-up; the compiler solves the hand contact and draw.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the cited HUMAN_FIREARM_DRAW preset values onto the authored params and forwards to Handling.pickUp, without computing the draw path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.draw: Composes grabbing the holstered firearm grip and lifting it clear through the handling template's pick-up; the compiler solves the hand contact and draw. It promises the firearm taken by its grip and lifted 0.15 m clear. The feature case `firearm-draw` in `packages/motions/src/executable/cases/feature/firearmFeatures.ts` draws a pistol from beside the right hip, and requires the right hand gripping it at the film end and its `grip` site risen by at least 0.15 m less the site tolerance from the film start to the film end.

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes grabbing the holstered firearm grip and lifting it clear through the handling template's pick-up; the compiler solves the hand contact and draw.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the cited HUMAN_FIREARM_DRAW preset values onto the authored params and forwards to Handling.pickUp, without computing the draw path.

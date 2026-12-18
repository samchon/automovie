# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs ordered supported stances through performStances, which declares the AutoMovieMotionHumanBase.support operation on a support phase clock and returns the prepared sequence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performStances only wraps the authored stances in the Base.support primitive and a literal fixed phase length, then compiles through prepareBuiltinMotion with SUPPORT_CUTS; no stance contact or transfer is calculated inside the template.

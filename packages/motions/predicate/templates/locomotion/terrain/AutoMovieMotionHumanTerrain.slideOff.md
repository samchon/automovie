# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.slideOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the slide-off stance sequence through performStances with HUMAN_SUPPORT_SLIDE_OFF stances and a standing ending, returning the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

slideOff supplies the cited stance and ending data to performStances, which declares the support operation and compiles through prepareBuiltinMotion; the compiler resolves the edge contact, leg lowering and standing recovery.

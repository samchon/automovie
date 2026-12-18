# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.floating

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Floats on the back through aquaticSwim with the authored water and cycles over the fixed float stroke, returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floating passes the authored params with the literal float stroke to aquaticSwim, which creates the surface phase and compiles via prepareBuiltinMotion; the compiler resolves the passive floating pose and buoyancy.

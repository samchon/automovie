# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Treads water through aquaticSwim with the authored water and cycles over the fixed treadWater stroke, returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

treadWater forwards the authored params with the literal treadWater stroke to aquaticSwim, which builds the surface phase and compiles the swim declaration via prepareBuiltinMotion; the compiler computes the upright treading motion.

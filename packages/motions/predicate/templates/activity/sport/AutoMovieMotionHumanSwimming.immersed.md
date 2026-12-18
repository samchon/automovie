# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.immersed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs an immersed action through swimmingImmersed, declaring a single immersed phase referencing an AutoMovieMotionHumanWater.immersed operation with authored water, speed and stroke for the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

swimmingImmersed maps authored water, speed and stroke into the Water.immersed primitive, builds a fixed duration parameter phase and compiles through prepareBuiltinMotion; the compiler computes buoyancy, glide, stroke and stopping motion.

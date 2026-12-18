# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Swims or treads at the surface through aquaticSwim, declaring a surface swim phase over an AutoMovieMotionHumanBase-compatible swim operation with authored kind, water, count, turn and manner for the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

swim maps authored params to stroke, water, cycles and turn literals, while aquaticSwim only builds the surface phase and compiles the swim operation through prepareBuiltinMotion with SURFACE_SWIM_CUTS; the compiler computes the stroke cycles, turns and buoyancy.

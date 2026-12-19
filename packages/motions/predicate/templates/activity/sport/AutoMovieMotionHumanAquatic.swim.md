# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Swims or treads at the surface through aquaticSwim, declaring a surface swim phase over an AutoMovieMotionHumanBase-compatible swim operation with authored kind, water, count, turn and manner for the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

swim maps authored params to stroke, water, cycles and turn literals, while aquaticSwim only builds the surface phase and binds the swim operation to its module-constant AutoMovieMotionCompiler.human composition with SURFACE_SWIM_CUTS; the compiler computes the stroke cycles, turns and buoyancy.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAquatic.swim declares: Swims or treads at the surface through aquaticSwim, declaring a surface swim phase over an AutoMovieMotionHumanBase-compatible swim operation with authored kind, water, count, turn and manner for the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/swimFeatures.ts ("swim") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

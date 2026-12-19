# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the authored route through performTravel with the declared run travel from declareWalk and the RUN_INTERRUPTS cut table, returning the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

run passes the authored params with the optional run pace default to declareWalk, which only maps floor targets and travel props, and performTravel binds them to its module-constant AutoMovieMotionCompiler.human composition; the RUN_INTERRUPTS and GAIT data are declarations, with no solver left here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.run declares: Runs the authored route through performTravel with the declared run travel from declareWalk and the RUN_INTERRUPTS cut table, returning the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); packages/motions/src/executable/cases/feature/sportFieldFeatures.ts ("sport-high-jump", "run", "fosburyFlop") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

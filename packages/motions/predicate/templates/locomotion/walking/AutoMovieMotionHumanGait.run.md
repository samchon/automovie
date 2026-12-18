# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs the authored route through performTravel with the declared run travel from declareWalk and the RUN_INTERRUPTS cut table, returning the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

run passes the authored params with the optional run pace default to declareWalk, which only maps floor targets and travel props, and performTravel prepares the composition through prepareBuiltinMotion; the RUN_INTERRUPTS and GAIT data are declarations, with no solver left here.

# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Swings from a rope, releases and lands through apparatusRopeSwing, combining AutoMovieMotionHumanBase.swing, a carried AutoMovieMotionHumanFlight.arc and Flight.land over swing, release and land phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusRopeSwing only packages authored anchor, rope, landing, release and seconds data into literal grip, swing, arc, landing and phase declarations and compiles through prepareBuiltinMotion; the compiler computes swing velocity, release flight and touchdown.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanApparatus.ropeSwing declares: Swings from a rope, releases and lands through apparatusRopeSwing, combining AutoMovieMotionHumanBase.swing, a carried AutoMovieMotionHumanFlight.arc and Flight.land over swing, release and land phases to return the prepared result. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.dive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs a platform dive through aerialPlatformDive, combining AutoMovieMotionHumanFlight.takeoff, an arc toward a water-height hand landing and AutoMovieMotionHumanWater.immersed on push, flight and waterEntry phases to return the prepared dive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialPlatformDive packages authored support, water, push, depth, shape, lineup and stop data into Flight and Water declarations, using aerialCourse and a literal water world target, then compiles through prepareBuiltinMotion; no hand entry, flight or immersion is computed in the template.

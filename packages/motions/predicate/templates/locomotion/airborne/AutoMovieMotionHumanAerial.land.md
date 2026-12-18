# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs landing recovery through aerialLand, which declares an AutoMovieMotionHumanFlight.land from start to end with authored feet, surface and depth and returns the prepared landing over the recover parameter.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aerialLand only wraps the authored landing fields into the Flight.land primitive and compiles the absorb sequence through prepareBuiltinMotion; the compiler computes the touchdown absorption and rise.

# src/templates/archery/AutoMovieMotionArcheryFlight.ts#AutoMovieMotionArcheryFlight.prepare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the arrow's flight declaration with the projectile stick primitive so it stops in the first target or ground; the compiler integrates the shot and impact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Uses literal defaults for length zero, identity roll and the cited arrow embed depth, and computes end as start plus duration, without solving arrow flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionArcheryFlight.prepare` keeps its promise: Combines the arrow's flight declaration with the projectile stick primitive so it stops in the first target or ground; the compiler integrates the shot and impact. The loose-arrow promise is exercised by the `archery-loose` SDK case in `src/executable/cases/feature/archeryFeatures.ts`, which checks release ordering and the bow and arrow contacts after the prepared flight.

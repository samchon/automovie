# src/templates/archery/AutoMovieMotionArcheryFlight.ts#AutoMovieMotionArcheryFlight.prepare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the arrow's flight declaration with the projectile stick primitive so it stops in the first target or ground; the compiler integrates the shot and impact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Uses literal defaults for length zero, identity roll and the cited arrow embed depth, and computes end as start plus duration, without solving arrow flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionArcheryFlight.prepare: Combines the arrow's flight declaration with the projectile stick primitive so it stops in the first target or ground; the compiler integrates the shot and impact. The public SDK test `packages/motions/src/templates/archery/AutoMovieMotionArcheryFlight.test.ts` ("archery flight prepare stops the arrow in the first target it strikes") shoots an arrow at 20 m/s along +Z from 1.2 m toward an unbounded plane target `butt` facing it at z = 5, over a floor at 0, and plays the movement through the motion compiler. It requires the play to succeed, the arrow's root to start at the stated origin, the arrow to publish `impact:butt` and no `impact:ground`, its `impact` to fall inside the flight and ahead of the origin, and its pose midway between the impact and the end to equal its pose at the end. It does not read the flight path or the embed depth.

# src/templates/archery/AutoMovieMotionArcheryFlight.ts#AutoMovieMotionArcheryFlight.prepare

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Projectile.stick` is the whole flight. The template only names its fields for an arrow: the nock as origin, the mount's velocity as carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Origin, velocity or aimed speed, length, embed depth, targets and the two film seconds are given and pass through. The path and the strike are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays a flight. The test beside the file shoots an arrow at a plane 5 m away and asks for `impact:butt` before the ground and an arrow at rest from the impact on.

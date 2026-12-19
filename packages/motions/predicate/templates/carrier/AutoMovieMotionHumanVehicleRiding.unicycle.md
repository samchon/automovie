# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a pedal-duration seated ride with live left and right foot plants on the supplied pedal sites through CARRIED_RIDE; the compiler solves balance and pedaling.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal pedal phase, ride posture and footPlant records from the authored duration, seat and pedal sites, without solving wheel or balance motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.unicycle: Combines a pedal-duration seated ride with live left and right foot plants on the supplied pedal sites through CARRIED_RIDE; the compiler solves balance and pedaling. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding unicycle refuses an unstaged unicycle") exercises `AutoMovieMotionHumanVehicleRiding.unicycle` directly and asserts that vehicle riding unicycle refuses an unstaged unicycle.

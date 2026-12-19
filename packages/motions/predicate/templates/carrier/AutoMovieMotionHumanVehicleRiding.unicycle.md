# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a pedal-duration seated ride with live left and right foot plants on the supplied pedal sites through CARRIED_RIDE; the compiler solves balance and pedaling.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal pedal phase, ride posture and footPlant records from the authored duration, seat and pedal sites, without solving wheel or balance motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.unicycle: Combines a pedal-duration seated ride with live left and right foot plants on the supplied pedal sites through CARRIED_RIDE; the compiler solves balance and pedaling. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding unicycle refuses an unstaged unicycle") calls `AutoMovieMotionHumanVehicleRiding.unicycle` on the `saddle`, `leftPedal` and `rightPedal` sites of prop `unicycle`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged unicycle, so the ride itself is unmeasured.

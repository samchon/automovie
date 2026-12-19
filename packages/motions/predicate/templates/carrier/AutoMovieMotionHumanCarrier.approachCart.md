# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the walk to both cart handles with paired grip closures through CARRIER_WALK; the compiler solves travel, reach and grasp contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal walk, aimed reach, longest and default-grip phase nodes plus handleGrip declarations from the authored cart and handle names, without reading cart geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrier.approachCart: Composes the walk to both cart handles with paired grip closures through CARRIER_WALK; the compiler solves travel, reach and grasp contacts. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier approachCart refuses an unstaged cart") exercises `AutoMovieMotionHumanCarrier.approachCart` directly and asserts that carrier approachCart refuses an unstaged cart.

# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the walk to both cart handles with paired grip closures through CARRIER_WALK; the compiler solves travel, reach and grasp contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal walk, aimed reach, longest and default-grip phase nodes plus handleGrip declarations from the authored cart and handle names, without reading cart geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrier.approachCart` keeps its promise: Composes the walk to both cart handles with paired grip closures through CARRIER_WALK; the compiler solves travel, reach and grasp contacts. The carrier support path is exercised by the car-entry SDK case `carrier-car-get-in` in `src/executable/cases/feature/carrierFeatures.ts`; this template has no dedicated case of its own yet.

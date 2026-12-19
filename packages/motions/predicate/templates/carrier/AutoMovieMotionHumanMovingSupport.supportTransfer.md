# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines lift, lead, boarded phases with one board operation and transfer cuts through CARRIER_BOARDING; the compiler solves the deck transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase durations from approach, transfer and settle and forwards authored support destinations and rail hands, without computing foot placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanMovingSupport.supportTransfer` keeps its promise: Combines lift, lead, boarded phases with one board operation and transfer cuts through CARRIER_BOARDING; the compiler solves the deck transfer. The moving-support path shares the carrier support laws with `ride-motorcycle-seated` in `src/executable/cases/feature/rideFeatures.ts`; no dedicated SDK case yet drives this template.

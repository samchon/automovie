# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Wraps the authored destination point in a literal identity world frame target and passes it to pushCarrier, without deriving route or speed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrier.push` keeps its promise: Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows. The carrier support path is exercised by the car-entry SDK case `carrier-car-get-in` in `src/executable/cases/feature/carrierFeatures.ts`; this template has no dedicated case of its own yet.

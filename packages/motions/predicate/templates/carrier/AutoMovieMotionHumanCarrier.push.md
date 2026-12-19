# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Wraps the authored destination point in a literal identity world frame target and passes it to pushCarrier, without deriving route or speed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrier.push: Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier push refuses an unstaged loaded carrier") exercises `AutoMovieMotionHumanCarrier.push` directly and asserts that carrier push refuses an unstaged loaded carrier.

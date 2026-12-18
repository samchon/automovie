# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Wraps the authored destination point in a literal identity world frame target and passes it to pushCarrier, without deriving route or speed.

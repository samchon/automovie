# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Shimmies along a ledge through ledgeShimmy, which declares old and next grip contacts on the lead and following hands with release and regrip times and returns the prepared transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

ledgeShimmy selects the following side through OTHER_SIDE, lays out literal support contacts and authored phase parameters, and compiles with prepareBuiltinMotion and LEDGE_SHIMMY_CUTS; the compiler solves the hand transfers and body support.

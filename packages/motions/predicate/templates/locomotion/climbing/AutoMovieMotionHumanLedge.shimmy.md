# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Shimmies along a ledge through ledgeShimmy, which declares old and next grip contacts on the lead and following hands with release and regrip times and returns the prepared transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

ledgeShimmy selects the following side through OTHER_SIDE, lays out literal support contacts and authored phase parameters, and binds them to its module-constant AutoMovieMotionCompiler.human composition with LEDGE_SHIMMY_CUTS; the compiler solves the hand transfers and body support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.shimmy declares: Shimmies along a ledge through ledgeShimmy, which declares old and next grip contacts on the lead and following hands with release and regrip times and returns the prepared transfer. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

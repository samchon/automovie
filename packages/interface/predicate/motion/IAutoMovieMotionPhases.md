# src/motion/IAutoMovieMotionPhases.ts#IAutoMovieMotionPhases

## @evidence contracts/development/common.md#meaningful-documentation

Phase readers take named instants and sample elapsed action seconds. `AutoMovieMotionHumanPhases` resolves aliases before preparing linear or minimum-jerk windows. `events()` lists published instants and aliases in time order. Silent phase names remain usable as instants. `shape` holds the endpoint values outside its keys and steps to the last key at a shared second. `influence` defaults each ramp to a tenth of its window and the peak to one.

## @evidence contracts/development/design.md#principled-representation `AutoMovieMotionHumanPhases.sequence` rejects repeated or reserved phase names and a sequence with no positive duration. It resolves seconds, cycle spans and pinned closing instants into one clock. The phase duration comes from that clock. Added aliases must have distinct names. Shape preparation requires at least one key in nondecreasing time order. Influence preparation requires a positive window, nonnegative ramps that fit together and a peak in [0, 1].

## @evidence contracts/development/design.md#minimal-and-owned-surface `prepareCustodyBend` uses `clock.instants` for its prepared sample times. `AutoMovieMotionHumanFoot` uses named times, `end`, eased progress and influence for foot commands. `AutoMovieMotionHumanHeldTool` uses uniform progress for tool travel, and `bowViolin` keys a scalar with `shape`. `AutoMovieMotionHumanAuthoring.prepare` publishes phase events and uses the same duration for the prepared plan.

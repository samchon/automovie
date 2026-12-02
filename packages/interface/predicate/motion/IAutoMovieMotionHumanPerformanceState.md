# src/motion/IAutoMovieMotionHumanPerformanceState.ts#IAutoMovieMotionHumanPerformanceState.IDrivenProp

## @evidence contracts/development/common.md#meaningful-documentation

The methods separate action replacement, admission and settlement from reads. Settlement binds the end frames and makes the final film-ordered spans available to preparation. `at` takes a film second and returns the latest writer that has begun.

## @evidence contracts/development/design.md#principled-representation

`replace` binds a span list to the action whose placed end can cut it. `admit` checks the resulting intervals for simultaneous writers. `settle` records the ordered spans and their final frames after placement. The lookup and the retained grip preparation use that same settled population.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The root writer index owns the interval and endpoint preparation. Playback uses its point lookup. Retained grip preparation enumerates the settled spans once to bind the hand offsets at the relevant end frames.

# src/motion/IAutoMovieMotionHumanPerformanceState.ts#IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan

## @evidence contracts/development/common.md#meaningful-documentation

The span names its two endpoints in film seconds. Its reader yields a rigid world frame at the supplied film second.

## @evidence contracts/development/design.md#principled-representation

The writer publishes the start, end and sampled transform as one unit. The preparation stage admits the placed span against other writers and supplies its settled endpoint for subsequent reads.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The span carries the clock bounds and the prepared transform reader. The owning writer index selects the active span and binds its endpoint. The grip reader owns the hand attachment.

# src/motion/IAutoMovieMotionHumanPerformanceState.ts#IAutoMovieMotionHumanPerformanceState.ICarrierBones

## @evidence contracts/development/common.md#meaningful-documentation

The reader accepts the batch's film second, a performer subject and a canonical bone index. It supplies the resolved carrier bones when that display batch already includes the requested demand. An unavailable demand returns undefined so the consumer can perform an independent read.

## @evidence contracts/development/design.md#principled-representation

The optional indexed result preserves the distinction between an admitted same-sample bone demand and a separate dependency. The display batch owns the exact-second check, performer lookup and canonical index mapping.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prepared prop reader asks only for the carrier dependency it needs. The authored display batch owns and reuses its resolved bones. The normal prop reader handles dependencies outside that batch.

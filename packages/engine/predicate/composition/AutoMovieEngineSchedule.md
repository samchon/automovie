# src/composition/AutoMovieEngineSchedule.ts#AutoMovieEngineSchedule.resolveResult

## @evidence contracts/development/common.md#meaningful-documentation

The success contains the placed schedule. A failure contains the placements already completed, or null if the scheduler completed none. A placement constraint identifies the authored node and film second and retains its engine diagnosis. A failed production callback carries the exact thrown value, the requesting placement and its film second.

## @evidence contracts/development/implementation.md#principled-implementation

The existing skip policy can recover an authored placement before it commits the failed node. An unrecoverable finding propagates through nested demands with its original placement. The throwing entry point rethrows the stored cause unchanged.

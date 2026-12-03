# src/geometry/IAutoMovieResolveContactEvents.ts#IAutoMovieResolveContactEvents.IContinuousRead

## @evidence contracts/development/common.md#meaningful-documentation

`first` owns the half-open search interval. A positive finite maximum width in seconds requests bounded subdivision for rigid paths. `terminal` separately owns the closing second.

## @evidence contracts/development/design.md#principled-representation

Rigid subdivision requires a touching or overlapping sample and a bracket that includes the first contact. A possible earlier contact beyond the requested width, incomplete coverage, or exhausted work returns an unresolved result. Analytic paths use exact root enclosures.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The caller supplies its temporal precision on the search, independent of the already bound geometry and motion paths. Omitting it keeps the existing conservative advance.

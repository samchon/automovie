# src/model/IAutoMovieGeometryUnreadNamesInput.ts#IAutoMovieGeometryUnreadNamesInput.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolve` declares the optional resolver returning raw root occurrences for `"part-model"` references during unread-name analysis, consumed by `src/internal/part-model/findUnreadNames.ts#findUnreadNames`. It treats reference reads as unknown when resolution fails, covers every admitted reference id and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the raw declaration for the referenced id is needed during traversal.
- Shape construction: No shape is constructed by the callback; traversal inspects authored use metadata only.
- Spatial queries: No spatial query is performed.
- Coupling: Referenced id and current path are coupled in traversal so names passed to resolved children count as read; absent resolver counts every reference as read.
- Numerical decisions: No numerical computation is part of the resolver contract.
- Approximation: No approximation is used by the declaration lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`findUnreadNames` resolves declarations during one traversal without retaining cross-request caches as stated by the input contract; repeated calls re-traverse deterministically.

- satisfied: true

# src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.ts#IAutoMovieBicubicAtlasRegistry64.IResult.comparePhase

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieBicubicAtlasRegistry64.IResult.comparePhase](../../../src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.ts), through [bicubicAtlasRegistry64.ts](../../../src/internal/curve/engineCurve/bicubicAtlasRegistry64.ts), orders normalized boundary samples by exact dyadic phase for edge sorting and partial interval assignment. Distinct authorities remain separate.

[IAutoMovieBicubicAtlasRegistry64.test.ts](../../../src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.test.ts) covers equal rounded values with distinct keys and equal dyadics with different exponents. Compare an independently aligned integer ordering.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.test.ts#IResult.comparePhase enforces strict total order, breaks binary64 ties by exact dyadic keys, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Unequal numeric values need zero key parses. Identical keys also skip decoding. Only a tie between different keys needs two integer parses. No shape or mass is built.
- Shape construction: The order determines shared samples across coarse, split and reversed uses. The comparator emits no faces.
- Spatial queries: A total phase order supports [interval lookup](../../../src/internal/curve/engineCurve/atlasPhaseRange.ts). A final binding covering the full authority gives one last owner for all samples. Otherwise every incident subinterval contributes to last-use assignment. Euclidean proximity cannot establish boundary identity.
- Coupling: [Canonical phase construction](../../../src/internal/curve/engineCanonicalBoundary64/phase.ts) supplies each registered key. Align the dyadic exponents before comparing the integer significands. The signed comparison is independent of patch order.
- Numerical decisions: Check that one and one plus two to the minus 54 remain distinct despite equal rounded doubles. Equivalent powers of two compare equal. Count exact comparisons separately from numeric comparisons.
- Approximation: Order must be exact. A tolerance merge could change the last incident patch or delete a boundary occurrence.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the comparator with the prepared registry. No sample comparison reads patch controls or stores a prior answer. Change a binding and restore it, comparing sorted phases and interval membership with a new registry.

- satisfied: false

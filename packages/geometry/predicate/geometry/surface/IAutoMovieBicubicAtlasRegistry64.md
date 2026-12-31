# src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.ts#IAutoMovieBicubicAtlasRegistry64.IResult.comparePhase

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[IAutoMovieBicubicAtlasRegistry64.IResult.comparePhase](../../../src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.ts), made by [bicubicAtlasRegistry64](../../../src/internal/curve/engineCurve/bicubicAtlasRegistry64.ts), orders two samples of a shared edge by their exact place on it. The registry sorts its edges with it. [atlasPhaseRange](../../../src/internal/curve/engineCurve/atlasPhaseRange.ts) finds the samples of a part of an edge with it, and [emission](../../../src/internal/curve/engineCurveBicubicAtlasEmit64/emit.ts) orders samples that share a rounded place.

It reads the two samples alone. It has no tolerance and knows no patch.

`src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.test.ts#IResult.comparePhase enforces strict total order, breaks binary64 ties by exact dyadic keys, and preserves edit/undo parity` compares all pairs of four ordered samples. It has not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Different rounded places decide at once, and so do equal keys. Only different keys with one rounded place are parsed, two integers per comparison. No shape or mass is made.
- Shape construction: Not applicable. The order decides which samples patches share, but the comparison makes no face.
- Spatial queries: The order is total, so a range of an edge with s samples is found in about log2 s comparisons per end. The first end of a full edge and its last need none.
- Coupling: Nothing is solved. The order of patches does not enter.
- Numerical decisions: Every key is a whole number times a power of two, made by exact arithmetic in [phase](../../../src/internal/curve/engineCanonicalBoundary64/phase.ts). The comparison brings both to the smaller exponent and compares whole numbers. The rounded place is the correct rounding of the key, and rounding never reverses an order, so both ways of deciding agree.
- Approximation: None. Samples that differ by less than binary64 can show remain distinct and ordered.

The test covers a pair that differs by 2^-54 and one value written with two exponents. It does not count parses. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps no answer and reads no patch, so one registry serves every later comparison. An edited edge gives a new registry whose samples carry new keys, and an old key keeps its meaning.

`src/geometry/surface/IAutoMovieBicubicAtlasRegistry64.test.ts#IResult.comparePhase enforces strict total order, breaks binary64 ties by exact dyadic keys, and preserves edit/undo parity` counts no patch reads during a sort and compares an edited and restored registry.

- satisfied: true

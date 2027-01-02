# src/text/AutoMovieGeometryText.ts#AutoMovieGeometryText.compareCodeUnits

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryText.compareCodeUnits` delegates to `src/internal/text-order/compareCodeUnits.ts#compareCodeUnits`, returning -1, 0 or 1 for UTF-16 code-unit order of any two strings. Shared deterministic ordering belongs to Geometry records, and the operation performs no physical or volumetric calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the lexicographic comparison result is produced.
- Shape construction: No shape is built; the helper walks the two strings and compares code units.
- Spatial queries: No spatial query is performed.
- Coupling: One helper owns the ordering used by canonical output and sort tie-breaks.
- Numerical decisions: Comparisons are exact integer code-unit comparisons with no tolerance.
- Approximation: No approximation is used; case and prefix ordering are exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation is a direct call into `src/internal/text-order/compareCodeUnits.ts` with no module state, allocation or hidden cache; repeated comparisons are stateless.

- satisfied: true

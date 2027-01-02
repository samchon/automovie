# src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts#IAutoMovieBicubicAtlasPlan64.IResult.norm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieBicubicAtlasPlan64.IResult.norm` is the caller-supplied Euclidean norm helper stored in the prepared atlas plan result consumed by `src/internal/curve/engineCurve/bicubicAtlasPlan64.ts` and emission modules. It evaluates the norm of three components in their original unit and assumes its caller owns numeric admission. It belongs to the shared atlas-result contract in Geometry and computes no volume, mass or inertia.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the Euclidean norm of one triple is requested from the callback; the plan stores it for reuse by downstream emission/estimation.
- Shape construction: Inapplicable; a scalar arithmetic helper, not shape construction.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: The norm helper is coupled into the prepared result so every downstream estimate uses the same arithmetic authority; caller owns admission.
- Numerical decisions: Binary64 norm arithmetic at the callback implementation point; the contract assumes caller-owned numeric admission and does not claim certified norm bounds itself.
- Approximation: No approximation beyond binary64 rounding of the norm; the consumer must supply a scale-safe norm implementation for extreme inputs.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The function is stored on the prepared result once and reused across planning/emission calls rather than reconstructed per sample; it is an explicit result field, not a global/hidden cache.
- satisfied: true

# src/geometry/surface/IAutoMovieBicubicAtlasPlan64.ts#IAutoMovieBicubicAtlasPlan64.IResult.cross

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieBicubicAtlasPlan64.IResult.cross` is the caller-supplied three-dimensional cross-product callback stored in the prepared atlas plan result consumed by atlas estimation/emission helpers. It returns a new tuple in product-of-operand units without normalizing and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the cross-product tuple of two triples is requested; stored once in the prepared result for downstream reuse.
- Shape construction: Inapplicable; vector arithmetic helper, no shape constructed.
- Spatial queries: Inapplicable; no spatial search.
- Coupling: The callback is coupled to downstream normal/area estimates through the prepared result; operands' units multiply as documented and no normalization is performed.
- Numerical decisions: Binary64 cross-product arithmetic at the callback site; caller owns numeric admission.
- Approximation: No approximation beyond binary64 rounding; the callback contract does not claim certified bounds for extreme scales.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stored once on the prepared result and reused by planning/emission consumers; explicit field, no global cache.
- satisfied: true

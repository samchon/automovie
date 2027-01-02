# src/render/AutoMovieGeometryModelLod.ts#AutoMovieGeometryModelLod.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/model-lod/prepareCertifiedModelLod.ts#prepareCertifiedModelLod`, preparing camera-independent geometric LOD tiers for profitable models with source-precision budgets, triangle and byte reductions and monotone tier ordering. It serves every admitted request and creates reduced mesh geometry only; it computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only certified LOD tiers within the requested error budget and the retained full model basis are produced.
- Shape construction: Compatible parts share reduction sources across thresholds; every tier preserves source stream precision and does not increase triangles over a finer tier or add a threshold tier that reduces nothing.
- Spatial queries: View-independent error bounds are measured in model space; no per-view query is run during preparation.
- Coupling: Triangle budgets, upload byte counts and model-space error budgets are coupled per tier so a tier is admitted only when all constraints hold.
- Numerical decisions: Error bounds are computed against the source geometry in binary64; thresholds use the stated certification comparison.
- Approximation: Reduction error is certified against the requested budget; a model below reuse demand is measured and returned unreduced rather than approximated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The preparation reuses compatible part reduction sources across tiers and retries within the call; the returned `IPrepared` carries the certified tiers and source data so later selections do not rebuild them, with no global cache.

- satisfied: true

# src/render/AutoMovieGeometryModelLod.ts#AutoMovieGeometryModelLod.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`select` delegates to `src/internal/model-lod/selectCertifiedModelLod.ts#selectCertifiedModelLod`, deterministically selecting the coarsest tier certified for every supplied view and falling back to the full original otherwise. It supports a single view or list and computes no mass or geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the selected tier and view certification record are produced.
- Shape construction: No shape is constructed; the operation reads the prepared certificates and tier metrics.
- Spatial queries: View tests compare each view against each tier's certificate and coverage in model space, honoring the documented caller-scale conversion rules.
- Coupling: Selection couples every supplied view with each tier so a tier is chosen only if certified for all views.
- Numerical decisions: Certificate comparisons use the prepared error bounds; ties choose deterministically by the helper's ordering.
- Approximation: The selected tier's error bound is the certified budget; if no tier is certified, the full original is returned without reduction error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The selection reuses the tiers and certificates retained in the prepared handle without rebuilding or reducing; no hidden cache is kept and repeated equal inputs return the same selection.

- satisfied: true

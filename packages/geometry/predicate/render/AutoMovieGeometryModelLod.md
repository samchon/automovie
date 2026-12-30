# src/render/AutoMovieGeometryModelLod.ts#AutoMovieGeometryModelLod.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The root and render barrel expose `AutoMovieGeometryModelLod.prepare`. Geometry's `src/internal/model-lod/prepareCertifiedModelLod.ts` takes the model, reuse demand, error thresholds, locks and face groups. It retains the original for exact selection. Render has a distinct authored-tier path. A Geometry call alone cannot establish the behavior of that path. The earlier unit suite predates this implementation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `prepareRenderModelInventory` in `src/internal/render-inventory/measureRenderModel.ts` supplies the requested bounds and cost even on a refusal. No mass calculation is needed. Insufficient reuse or no positive threshold requests zero reducers.
- Shape construction: Each representative contributes one realized mesh to cost and bounds. Unchanged primitives and atlases retain that result across tiers. A reduced part gathers surviving vertices in the original precision of each stream. Float32 conversion of plain coordinates previously moved even locked vertices. Both uploaded bytes and triangles must decrease.
- Spatial queries: `findAttributeViolatingVertices.ts` maps candidate indices to source ordinals. No attribute search is needed without attributes or removed vertices. One removed vertex uses a single leaf. Multiple queries share one hierarchy per candidate and use `prepareNearestSurfaceSearch` with no early distance cutoff. Its interval comparisons retain possible ties for exact resolution by triangle ordinal. The old hint could settle an equal-distance choice by visit order. Worst-case overlapping boxes can still require every face. Node counts, primitive counts and barycentric witnesses need an independent all-face comparison.
- Coupling: For G eligible groups and T positive unique thresholds, source preparation and seam enumeration occur G times. Independent reductions would repeat setup GT times plus one per attribute retry. Only the retry receives violating vertices as extra locks. Each candidate must meet the geometric certificate before attribute inspection, and each retry must meet both tests.
- Numerical decisions: Local error divides the model budget by maximum absolute scale with downward rounding. Reported distances multiply by that scale with upward rounding. The maximum of the two directions and the two-sided bound must fit. A singular transform stays full. The normalized inverse transpose stretches a unit-sphere arc by at most the scale condition number. `scaleNormalAngleDegrees` rounds that product upward and caps it at 180 degrees.
- Approximation: `measureModelLocalBounds.ts` sends transformed coordinates to `measureReductionBounds` for a bounded midpoint and an outward radius. Reduction preserves the source law at kept vertices. Removed samples use color, UV, relief and normal limits on the nearest candidate triangle. Those discrete attribute checks alone do not bound arbitrary texture shading. A failed part retains its source.

`src/render/AutoMovieGeometryModelLod.test.ts` contains repeated spheres, differently scaled copies, an iterable lock, a flat sheet and edit restoration. The shared-generator, precision, directed-scale and tied-face cases still need independent controls. Neither the counts above nor current tier quality have a measured result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The request snapshots each distinct lock iterable and face-group array once. Repeated geometry and material can share only when the scale bounds, locks and groups also agree. `AutoMovieGeometryMeshReduction.prepare` owns the base mask and lazy source surface across every threshold and retry of a group. Attribute searches depend on the candidate and cannot use the source surface. No reducer survives preparation. Current comparisons must count source builds, retry mask isolation and unchanged recipe reuse, then compare tier contents, diagnostics and digests after edits and undo.

- satisfied: false

# src/render/AutoMovieGeometryModelLod.ts#AutoMovieGeometryModelLod.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/model-lod/selectCertifiedModelLod.ts` consumes the prepared tiers and one or more view budgets. It returns the first acceptable tier in descending threshold order or the full original. The earlier unit suite did not cover the current producer and projection calculation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Zero geometry realizations, vertex scans or mass aggregations occur during selection. An ineligible model or empty view list returns the original before any projection.
- Shape construction: The selected model is a supplied reference. No compaction, joins or trims occur here.
- Spatial queries: Projection reads scalar bounds. No tree or face search is needed.
- Coupling: V views and T tiers require at most VT calls to `certifyProjectedError`. Rejection stops that tier at its first failed view. The first fully admitted tier supplies the maximum pixel bound over its views.
- Numerical decisions: `certifyProjectedMeshError.ts` rejects missing positive perspective depth, exact passes and changed silhouette ownership. It accounts for deformation, lens margins and normal limits. `resolveProjectedMeshError.ts` compares squared terms on the input grid near an inclusive pixel limit or at extreme scale. Exact-branch counts and independent threshold comparisons remain open.
- Approximation: Every supplied view must bound the prepared model's two-sided error. Full geometry is the fallback when no tier qualifies. The input view bounds must cover the requested time span.

The public near, mid, far, zoom, telephoto and exact-pass cases in `src/render/AutoMovieGeometryModelLod.test.ts` need current comparisons with independently projected error and ordered tier choices.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared models and certificates serve every camera query without rebuilding their sources. View-only edits require a new selection. Source geometry, transform, lock, group or threshold edits require new preparation. Reordered views, restored inputs and warm selections still need observed build counts and comparison with fresh preparation.

- satisfied: false

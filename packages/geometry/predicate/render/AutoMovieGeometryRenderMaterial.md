# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.alphaMode

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`alphaMode` delegates to `src/internal/render-material/renderAlphaMode.ts#renderAlphaMode`, returning authored `alphaMode` when present and otherwise selecting blending from lower opacity. It applies to every admitted material and performs no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the resolved alpha mode is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Authored override and opacity fallback are coupled in one rule so all render consumers agree.
- Numerical decisions: The opacity comparison is exact against the opacity threshold defined by the helper.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rule is stateless and reads only the supplied material fields with no cache.

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.defaultMaterial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`defaultMaterial` delegates to `src/internal/render-material/defaultRenderMaterial.ts#defaultRenderMaterial`, returning the linear base color, metallic and roughness coefficients used for unassigned parts. It accepts no input and applies the same default to every material fallback; no geometry is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the default material coefficient triple is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The default coefficients are shared from one owner so all unassigned parts render alike.
- Numerical decisions: The returned coefficients are exact authored constants with no tolerance.
- Approximation: No approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns fresh values derived from one constant definition with no mutable cache.

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.resolveMaterial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveMaterial` delegates to `src/internal/render-material/resolveRenderMaterial.ts#resolveRenderMaterial`, resolving one material id across candidate models or simulated surfaces; identical duplicate records collapse and structural differences under one id are refused. It applies to every admitted lookup population and computes no shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only one complete material definition is returned or an ambiguity is refused.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; the lookup scans candidate records by stable id.
- Coupling: Candidate comparison and property-by-property equality are coupled so duplicates are accepted only when structurally identical.
- Numerical decisions: Property comparison distinguishes records structurally without tolerance-based merging.
- Approximation: No approximation is used; any structural difference under one id is refused rather than merged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolver reads the supplied population per call without caching candidates; candidate and property ordering are normalized so results and diagnostics are order-independent.

- satisfied: true

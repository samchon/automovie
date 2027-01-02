# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.bindingAsset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bindingAsset` delegates to `src/internal/texture-binding/readTextureBindingAsset.ts#readTextureBindingAsset`, returning the asset id named by either a bare binding or a structured reference. It covers both admitted binding forms uniformly and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the referenced asset id string is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Both binding forms share one reader so their asset ids cannot diverge.
- Numerical decisions: No numerical decision is made.
- Approximation: No approximation is used; the id is read literally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The helper reads the supplied binding directly without caching or mutation.

- satisfied: true

# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.normalizeBinding

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`normalizeBinding` delegates to `src/internal/texture-binding/normalizeTextureBinding.ts#normalizeTextureBinding`, turning a bare asset id into a structured reference in the slot's color space with default UV set, transform and sampler while returning structured references unchanged. It applies to every slot color space and performs no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the canonical texture reference for the slot is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Slot color space and binding structure are coupled so bare bindings adopt the slot's space while structured references keep their declaration.
- Numerical decisions: No numerical calculation beyond assigning default UV set zero and default transform/sampler constants.
- Approximation: No approximation is used; structured references are returned as the same object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation normalizes once per call without retaining a cache; structured references are passed through without copying.

- satisfied: true

# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`autoMovieSurfaceFeedWidth` delegates to `src/internal/render-texture/surfaceFeedWidth.ts#surfaceFeedWidth`, computing the integer pixel width of a feed layer's render target from box fractions, metric face extents and pixel height. It handles every admitted layer and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the target width in pixels is produced.
- Shape construction: No shape is constructed; the formula compares the box's metric aspect with pixel height.
- Spatial queries: No spatial query is performed.
- Coupling: Box fractions, face width/depth and pixel height are coupled in one metric-aspect formula.
- Numerical decisions: The width is `max(1, round(pixels * width * faceWidth / (height * faceDepth)))`, guarding degenerate ratios with the floor of one.
- Approximation: Rounding to an integer pixel width is the stated approximation; no additional margin is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The computation is stateless with no retained state or hidden cache.

- satisfied: true

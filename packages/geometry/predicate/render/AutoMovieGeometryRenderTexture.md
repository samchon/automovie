# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.bindingAsset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading the canonical asset ID from either a bare string `AutoMovieTextureBinding` or a structured `IAutoMovieTextureReference` in `src/internal/texture-binding/readTextureBindingAsset.ts` without needing a slot color space.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; O(1) string/property read with zero allocations.
- Shape construction: Reviewed and inapplicable; binding accessor.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and inapplicable; string extraction.
- Approximation: Reviewed and inapplicable; exact accessor.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.normalizeBinding

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns normalizing a bare asset ID or structured texture binding into canonical `IAutoMovieTextureReference` form for a known slot `colorSpace` in `src/internal/texture-binding/normalizeTextureBinding.ts`, returning structured references unchanged by object identity.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; allocates a reference record only for bare string bindings and returns already-structured references unchanged without copying.
- Shape construction: Reviewed and inapplicable; descriptor normalization.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and inapplicable; preserves declared `colorSpace` on structured references even when differing from slot default per contract.
- Approximation: Reviewed and inapplicable; exact normalization.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches; avoids allocating when input is already a structured reference.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns calculating the integer pixel width of a surface graphic feed layer's render target (`max(1, round(pixels * width * faceWidth / (height * faceDepth)))`) in `src/internal/render-texture/surfaceFeedWidth.ts` so Render allocates aspect-matched feed targets deterministically.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single closed-form scalar expression with zero allocations.
- Shape construction: Reviewed and inapplicable; render-target dimension calculation.
- Spatial queries: Reviewed and inapplicable; scalar arithmetic.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; floors width at `1` pixel so thin slivers stay drawable; nonfinite or zero-denominator (`height * faceDepth === 0`) behavior previously verified directly in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier result `3/3`).
- Approximation: Reviewed; rounds metric aspect width to nearest integer pixel count.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free helper with no caches.

Earlier checks passed in `src/render/AutoMovieGeometryRenderTexture.test.ts` (earlier results, `3/3` focused and 6354/6354 across Geometry).

- satisfied: true

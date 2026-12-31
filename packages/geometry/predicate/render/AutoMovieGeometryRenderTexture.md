# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.bindingAsset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading the asset ID of a texture binding, which is either the bare ID or a structured reference. `src/internal/texture-binding/readTextureBindingAsset.ts` needs no slot and no colour space. Render's `src/internal/material-textures/primeTextureCache.ts` collects the assets that it has to decode with it, and `resolveTextureCacheBinding.ts` finds the decoded source of a binding. Whether the asset exists is their question.

"bindingAsset reads bare string ids and structured texture references identically" in `src/render/AutoMovieGeometryRenderTexture.test.ts` covers the public call, and "bindingAsset, normalizeBinding, and autoMovieSurfaceFeedWidth handle unrelated sizes and bindings" in `src/render/AutoMovieGeometryRender.test.ts` covers other values. Neither has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the ID is asked for. One branch on the type gives it, and no reference record is built.
- Shape construction: Reviewed and inapplicable. A binding has no shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and inapplicable. One binding decides its own ID.
- Numerical decisions: Reviewed and inapplicable. No number is read.
- Approximation: Reviewed and inapplicable. The stored ID is returned as it is.

The work is one type test. Normalizing the binding first would build a record that these callers do not read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing and builds nothing. Both forms of a binding give one ID, so `primeTextureCache.ts` holds them as one entry of its set and decodes the asset once, and `resolveTextureCacheBinding.ts` finds that source again under the same ID.

- satisfied: true

# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.normalizeBinding

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns giving a binding its full reference form. `src/internal/texture-binding/normalizeTextureBinding.ts` takes the binding and the colour space of the slot. A bare ID gets that colour space and texture coordinate set 0. A structured reference states both itself. Exchange's `src/internal/delivery/gltf/prepareGltfMaterial.ts` writes the reference to a file, Render's `src/internal/material-textures/resolveMaterialTexture.ts` draws it, and Geometry's `src/internal/model-validation/materialTextureSlots.ts` lists it for checks and for the detail tiers of a model. The slot's colour space therefore follows a bare ID into the asset check.

Film's `packages/film/src/internal/reader/prepareProduction.ts#prepareProduction` prepares each play and layer. Its `prepareShot.ts#prepareShot` gives staged models, crowds, draws, prototypes, image lighting and graphic keys to `collectTextureUses.ts#collectTextureUses`. Render's `packages/render/src/internal/production-scheduling/selectFilmSubject.ts#selectFilmSubject` mounts the reader and calls `prepareFilmTextures.ts#prepareFilmTextures`. That function calls `src/internal/model-validation/validateTextureAssets.ts#validateTextureAssets` through `src/operations/AutoMovieGeometryModelValidationOperations.ts`. In the same directory as the validator, `materialImageSlots.ts#materialImageSlots` adds the sRGB MatCap to the references from `materialTextureSlots.ts`. The validator compares their resolved colour spaces with those of graphics and lighting. Render passes the result through `packages/render/src/internal/production-admission/projectInspectionResult.ts` to `inspectFilmProduction.ts` as playback findings.

The edit can establish a binding's exact production, consumer kind and id. A second edit might use another authorised image, so only the complete production input checks for stale uses. `src/internal/model-validation/validateTextureAssets.test.ts` checks that a second model's unused authorisation is stale while other productions and audio uses are ignored. Its supplied PNG facts cannot establish the result of a Host read. Film and Render still need a two-edit case with real files and a test of the missing-inventory finding.

"normalizeBinding wraps bare ids with slot colorSpace and texCoord 0 while returning structured references by identity" in `src/render/AutoMovieGeometryRenderTexture.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place. The answer rests on the source: the reference is a headless record that drawing, delivery and the asset check have to read alike, so it is made below all of them. No rule names a material or a model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A record is built for a bare ID alone. A structured reference is returned itself, so no field is copied.
- Shape construction: Reviewed and inapplicable. A binding has no shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. The slot settles the colour space of a bare ID only. A reference that states another colour space keeps it.
- Numerical decisions: Reviewed and inapplicable. The coordinate set is the constant 0 or a stored integer, and neither is rounded.
- Approximation: Reviewed and inapplicable. No value is estimated.

`src/internal/texture-binding/normalizeTextureBinding.test.ts` holds "assigns UV0 and the slot color space to a shorthand binding" and "returns an explicit reference itself even when the slot's color space differs". For a reference that differs from its slot, Render draws in the stated colour space, and `prepareGltfMaterial.ts` reports an error, because a glTF slot fixes its own. In `src/internal/model-validation/validateTextureAssets.test.ts`, “claims MatCap images as colours beside surfaces with and without UV slots” expects both the normal and MatCap paths when they give one carried image different intents. The validator gathers lighting and graphic bindings into the same comparison, and a case for them with an explicit colour space is still to be written. None of these cases has run on the present source, and no independent review has taken place. The answer rests on the source: one type test decides, and every field is a constant, the slot's colour space or the caller's own value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A bare ID gives a new record on every call, and a structured reference stays the caller's own object. The consumers read it without mutation. `resolveMaterialTexture.ts` writes to the texture, `prepareGltfMaterial.ts` to its own output and `materialTextureSlots.ts` stores it in a new slot. `resolveMaterialTexture.ts` normalizes once and passes the reference on to the resolver, so the drawing path has no second normalization. Geometry keeps no record across calls.

For an edit, `src/internal/model-validation/validateTextureAssets.ts#readEdit` retains facts or a refusal once per registered path. Film retains the model id, materials and image ids in `packages/film/src/internal/reader/collectTextureUses.ts#model` as specified by `packages/interface/src/validation/IAutoMovieTextureClosureInput.ts#IAutoMovieTextureClosureInput.IModel`. The validator builds the carried id set in the same traversal as the material slots. Each Film graphic names the exact draw model by index, so another model with the same id cannot supply its carried images. The synchronous case "a carried image needs no ledger row" in `src/internal/model-validation/validateTextureAssets.test.ts` expects no finding for local `oak.png` with no record. It does not exercise duplicate ids or count file reads. Render's `packages/render/src/internal/surface-graphics/createProjectAssetReader.ts` sends the ledger path and digest to `packages/host/src/internal/page/createAssetPlugin.ts#sendAsset`. Host hashes the returned bytes. `src/internal/model-validation/readImageFacts.ts` reads only headers. `packages/render/src/internal/production-scheduling/prepareFilmTextures.ts` retains admitted graphic bytes until the first placement asks for them. Its `loadImage` shares the decode promise, hands each placement a clone and releases the source when the film closes. `prepareFilmSurfaceGraphics.ts` supplies the exact shot id. Render still needs cases for concurrent reads, changed bytes, distinct same-id models, denied shots and disposal during decode. No current run or independent review establishes those behaviours. They concern the files behind a reference. The reference itself is made once where a binding meets its slot, and nothing derived from it is kept in Geometry, so an edit leaves nothing stale here.

- satisfied: true

# src/render/AutoMovieGeometryRenderTexture.ts#AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the pixel width of a feed that a surface graphic shows. `src/internal/render-texture/surfaceFeedWidth.ts` takes the pixel height, the share of the face that the layer covers and the metric size of the face. Render's `src/internal/surface-graphics/prepare.ts` asks for it in `rasterOf`, for camera feeds and for the screens that show another shot, and allocates the target. The limit of the graphics device on a texture size is Render's to apply.

"autoMovieSurfaceFeedWidth computes rounded aspect width and floors thin slivers at 1 pixel" in `src/render/AutoMovieGeometryRenderTexture.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One width is asked for and one expression gives it. No target or picture is built.
- Shape construction: Reviewed and inapplicable. The two sizes of the face stand for its shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. Width and height meet in one ratio of the metric size of the layer, so the pixels of the feed are square on the face.
- Numerical decisions: Reviewed and applied. The ratio is rounded to the nearest whole pixel and is at least 1. Its divisor is positive for every admitted layer: Film's `src/internal/reader/surfaceGraphics.ts` refuses a layer without height, and `prepare.ts` leaves out a track whose surface lacks a positive width or depth. The width could leave the range of binary64 only on a face about 1e-300 m deep.
- Approximation: Reviewed and applied. Rounding moves the width by at most half a pixel, which is the least error that a whole width allows. That is within 0.5% from a width of 100 pixels on.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing. `prepare.ts` asks twice for a layer, once to check it against the texture limit and once to allocate its target. Each answer is one division, which costs less than a table by key and layer. The targets last as long as the prepared shot, so a frame asks for no width. An edit of the layer or the surface needs a new preparation of the shot graphics.

- satisfied: true

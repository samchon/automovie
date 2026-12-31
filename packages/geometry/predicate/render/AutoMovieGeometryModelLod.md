# src/render/AutoMovieGeometryModelLod.ts#AutoMovieGeometryModelLod.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/model-lod/prepareCertifiedModelLod.ts` takes a compiled model, its number of uses, error thresholds, locks and face groups, and gives reduced models with certificates beside the untouched original.

The result is a shape construction with its error bound: each tier is a whole compiled model whose reduced parts lie within a stated distance of the source. That belongs to Geometry, which owns meshes and models. The request holds no camera, buffer or device, and drawing stays with Render. Render's own `src/internal/model-lod/prepareCertifiedModelLod.ts` answers another input, a drawn buffer, and both reduce through `AutoMovieGeometryMeshReduction`.

Any compiled model is accepted. An indexed mesh of four triangles or more is reduced, and a skinned, morphing, formula or singularly scaled part keeps its geometry. Distances follow from the asked thresholds and the scale of each part. A normal follows the certified bend, and attributes have the limits stated in the next answer. No rule reads a name, a body part or a kind of model. `src/render/AutoMovieGeometryModelLod.test.ts` asks for closed spheres, scaled and locked copies, a skinned neighbour and an open flat sheet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. [prepareRenderModelInventory.ts](../../src/internal/render-inventory/prepareRenderModelInventory.ts) supplies bounds and cost even on a refusal. No mass is computed. Too few uses or no positive threshold cause no reduction.
- Shape construction: Reviewed and applied. Each distinct geometry is realized once for cost and bounds, and unchanged parts keep it in every tier. One reduced geometry serves its whole group and keeps the precision of each stream. It has fewer triangles and no more vertices than the one it replaces, so its buffer is smaller and the triangles of the model decrease. The bytes of a tier can still exceed those of the original, because parts that shared one buffer need two where only one of them is reduced. A tier formerly was dropped for that, which left a model without any tier beside a copy at a hundred times the scale.
- Spatial queries: Reviewed and applied. Without attributes there is no attribute search. Each surface builds its own hierarchy on the first nearest query. Matching triangles with identical streams need no comparison. The bound between the vertices runs only for a candidate whose removed vertices all hold. For F triangles across both surfaces, `boundSurfaceAttributes.ts` permits splits only during the first 64F visits. The F initial triangles and at most two children per split give at most 129F pieces to check. An unresolved limit counts as a loss.
- Coupling: Reviewed and applied. Thresholds ascend. G groups prepare G sources and try at most four candidates for each threshold, and each candidate locks the vertices whose attributes the earlier ones lost. A group keeps its finest certified geometry until one with fewer indices is certified, so a coarser tier never holds more triangles than a finer one.
- Numerical decisions: Reviewed and applied. The local error is the budget divided by the greatest scale, rounded down. Reported distances are multiplied by it and rounded up. A singular transform stays full. The bend of a normal grows by at most the condition number of the scale and is capped at 180 degrees.
- Approximation: Reviewed and applied. The limits are 1.5e-4 in linear colour, just under half of the smallest 8-bit sRGB step, 1e-4 in relief, and the certified bend and half a degree for a normal. `listImageTurns.ts` lists the coordinate sets that the material reads and how often an image repeats over one unit of each. Such a set may move its image by at most 1e-4 of its width, less than half a texel of 4096. A set that no image reads shows nothing and has a wider allowance.

The images formerly had the wider allowance too, which let one slide by about a quarter of its width beside the pole of a sphere. That fault is repaired in the source.

The limits formerly held at removed vertices alone. Two triangles of a flat quad whose corners hold 0, 1, 0 and 1 give 0 or 1 at its middle, depending on the diagonal, so a candidate that flipped the diagonal removed no vertex and passed. `findAttributeViolatingVertices.ts` states the limits, and `certifySurfaceAttributes.ts`, which also serves `AutoMovieGeometryMeshReduction`'s public `certifyAttributes`, holds colour, relief, normals and the coordinates that an image reads to them over both whole surfaces. `boundSurfaceAttributes.ts` pairs a convex piece of a triangle with one triangle of the other surface by taking each corner to the nearest point there, and the points between follow linearly. The attributes are linear on both and the distance is convex, so their greatest differences lie at the corners. `boundTurn.ts` bounds the turn of a normal from the same corners. A piece that exceeds a limit is divided along the sides of the other triangle and then halved up to five times. The bound can refuse a sound candidate and cannot accept one that breaks a limit beyond rounding.

`src/internal/model-lod/findAttributeViolatingVertices.test.ts` flips such a quad just below and above each limit, with one and sixteen image turns, asks for a part that only one surface has, and bounds the reads for two sizes of a sheet. All seven passed on this source. So did "separates scaled/locked/grouped copies, consumes iterable locks once, hashes locks/groups/tier geometry, and protects flat-sheet attributes" in `src/render/AutoMovieGeometryModelLod.test.ts`, which needs a tier for one of two copies that share a buffer and holds a lone colour, normal and coordinate in the middle of a sheet. "selects certified tiers deterministically across views, telephoto, zoom spans, exact passes, and edit/undo" there got both of its tiers under the bound. How many tiers of curved and textured models survive the bound is not measured. The experiment is in `.wiki/engine/model-lod-attributes.md`. It concerns the use of the operation and not the truth of a certificate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request copies each distinct lock list and face-group array once. A list local to the request names each large array by its digest, so the source digest, the group keys and every tier hash its bytes once. Parts share a reduction only when geometry, material, scale bounds, locks and face groups agree. `AutoMovieGeometryMeshReduction.prepare` builds the base mask and the source surface once per group for all thresholds and attempts. `prepareAttributeSurface.ts` indexes the source triangles for the attributes once per group too, at the first candidate that needs them. Each new candidate needs its own hierarchy. No reducer and no list outlives the request.

The digest names what the tiers depend on: identity, placement, the geometry of each part, locks, face groups, thresholds and the image turns of its material. A new colour leaves it and the reduced geometry valid, so a caller can keep them. Another coordinate set or repetition changes it and needs a new preparation, as the JSDoc states. The test stage has to count hashed bytes, sources and attempts, and to compare tiers after an edit and its undo.

- satisfied: true

# src/render/AutoMovieGeometryModelLod.ts#AutoMovieGeometryModelLod.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/model-lod/selectCertifiedModelLod.ts` takes the prepared tiers and one or more views, and gives the coarsest tier that every view admits, or the original.

The question is static: does the surface error of a tier, projected at the stated depth and focal scale, stay within the asked number of pixels? Geometry owns it because it owns the certificate and its projection, `AutoMovieGeometryMeshReduction.certifyProjectedError`, which Render's selection for drawn buffers uses too. A view is a record of numbers. Placing the camera stays with Film and drawing the chosen tier with Render.

Perspective and orthographic views, one view or all views of a zoom, and any prepared model are answered by one rule. The limits are those of the request, and an exact pass or a missing depth gives the original. Nothing depends on what the model shows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Selection realizes no geometry, reads no vertex and computes no mass. An ineligible model or an empty list of views gives the original before any projection.
- Shape construction: Reviewed and inapplicable. The selected model is a supplied reference.
- Spatial queries: Reviewed and inapplicable. Projection reads scalar bounds.
- Coupling: Reviewed and applied. V views and T tiers need at most VT projections, and a tier ends at its first refused view. Triangles never increase with the threshold, so the first admitted tier from the coarse end is also the smallest.
- Numerical decisions: Reviewed and applied. `certifyProjectedMeshError.ts` refuses a missing positive depth, an exact pass and a changed owner of the silhouette, and accounts for deformation, lens margins and normal limits. `resolveProjectedMeshError.ts` compares squared terms exactly near the inclusive limit or at an extreme scale. The certificate already holds the scale of each part, for lengths and for normals. Views are stated in the space of the model, and the JSDoc of `select` says how a caller carries a further scale into depths, extents, focal scales and the normal limit.
- Approximation: Reviewed and applied. Every view bounds the two-sided surface error that the certificate states, and the full geometry remains when none does. The result is as good as that certificate, whose attributes the answer of `prepare` describes.

"selects certified tiers deterministically across views, telephoto, zoom spans, exact passes, and edit/undo" in `src/render/AutoMovieGeometryModelLod.test.ts` covers near, middle, far and exact views. It passed with two tiers. No independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One prepared record answers every view without a new source, reduction or hierarchy. A changed view needs a new selection alone, and a restored view gives the first answer, because selection reads its two arguments and keeps nothing. A changed model, lock, face group or threshold needs a new preparation.

- satisfied: true

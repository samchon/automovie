# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.alphaMode

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the coverage of a material that states none. `src/internal/render-material/renderAlphaMode.ts` keeps a stated mode and otherwise gives "blend" below full opacity and "opaque" at it. Exchange's `src/internal/delivery/gltf/prepareGltfMaterial.ts` and Render's `src/internal/material-textures/buildRenderMaterial.ts` and `src/internal/skeletal-pose/prepareMaterialNumbers.ts` call it, so an exported file, a drawn material and an animated one follow one rule.

"alphaMode honors explicit alphaMode and selects blend iff opacity < 1 otherwise" in `src/render/AutoMovieGeometryRenderMaterial.test.ts` covers the public call, and "alphaMode, defaultMaterial, and resolveMaterial handle unrelated records and conflicts" in `src/render/AutoMovieGeometryRender.test.ts` covers other records. Neither has run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two fields are read and one word is returned.
- Shape construction: Reviewed and inapplicable. A material has no shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and applied. A stated mode settles the answer before the opacity is read.
- Numerical decisions: Reviewed and applied. The opacity is compared with exactly 1. The public case holds 1, 0.9999 and 0.
- Approximation: Reviewed and inapplicable. No tolerance enters. An opacity just below 1 blends, and that is the declared meaning.

The test stage has to add a stated `null`, which the source treats like an absent mode.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing. `buildRenderMaterial.ts` asks once per built material and `prepareGltfMaterial.ts` once per exported one. `prepareMaterialNumbers.ts` asks again only when a driven number has changed, because the opacity can cross 1 between two frames, and marks the material for recompilation only when the blending changed. The restored opacity gives the first mode again. No geometry is built on any of these paths.

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.defaultMaterial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the look of a part without a material. `src/internal/render-material/defaultRenderMaterial.ts` reads colour and roughness from `src/internal/physical-material/UNSTATED_LOOK.ts`, which the model and environment assembly also read, so an unstated look has one source. Exchange's `prepareGltfMaterial.ts` exports it. Render's `src/internal/material-textures/createDefaultRenderMaterial.ts` draws it, and `src/internal/scene-assembly/buildMaterialLibrary.ts` gives it to a cited material that no model declares.

"defaultMaterial returns fresh linear surface coefficients without aliasing" in `src/render/AutoMovieGeometryRenderMaterial.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Colour, metallic share and roughness are returned, and no texture or other field is made up.
- Shape construction: Reviewed and inapplicable. A material has no shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and inapplicable. The three values do not depend on each other.
- Numerical decisions: Reviewed and applied. The stored colour is sRGB text and is converted to linear light by the shared `srgbHexToLinearColor.ts`. `createDefaultRenderMaterial.ts` passes the three components on as linear ones.
- Approximation: Reviewed and applied. The look is a drawing choice and no measurement. Model and environment checks report it as such.

The work is one colour conversion. The public case checks ranges and separate records but not the values. The test stage has to compare them with an independent conversion, because a colour left in sRGB lies in the same range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call converts the colour again and returns a record that its caller may change. Render asks once for each material object that it creates. `buildModelTemplate.ts` and `prepareApplyLook.ts` in `src/internal/scene-assembly` both keep the created material under a key, so equal parts of one model share it and cause no second call. Three component conversions are small beside that material object, and a shared constant would let one writer change every other part. No geometry is built.

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.resolveMaterial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/render-material/resolveRenderMaterial.ts` finds one material ID among the declarations of several models and throws the reason when it is absent or stated in conflicting ways. It shares `resolveRenderMaterialCandidates.ts` with `prepareRenderMaterialTable.ts`, which answers a set of IDs in one pass.

A part names a material of its own model. A simulated surface such as `IAutoMovieFluidFeature` holds a material ID and no model, and that contract asks that the ID resolve to exactly one compiled definition. This operation decides that question for one ID over the models it is given. It reads declarations of compiled models and compares records, so it belongs to Geometry, which owns models. Creating a material for the graphics device stays with Render, whose `src/internal/scene-assembly/buildMaterialLibrary.ts` takes the table for many IDs and draws a fallback where this form refuses.

The rule is the same for every ID and model: equal records are one definition, and any difference is a conflict. No substance, surface or property is named. `src/render/AutoMovieGeometryRenderMaterial.test.ts` and `AutoMovieGeometryRender.test.ts` ask for wood, steel and stone, in either order of the models, absent and in conflict.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The lookup collects only declarations with the asked ID, and the table groups the requested IDs in one pass.
- Shape construction: Reviewed and inapplicable. No mesh can settle a conflict of materials.
- Spatial queries: Reviewed and inapplicable. Model names are ordered by code unit.
- Coupling: Reviewed and applied. K equal candidates need K − 1 comparisons of names and K − 1 of records for a running minimum, without a sorted copy. Only a conflict sorts the candidates for its message.
- Numerical decisions: Reviewed and applied. `sameRenderMaterialRecord.ts` compares defined own members recursively and primitives by equality. Ordered lists agree in length and every element, and the first difference ends the comparison.
- Approximation: Reviewed and inapplicable. No digest or tolerance stands in for equality.

`src/internal/render-material/sameRenderMaterialRecord.test.ts` covers member order, undefined members, changed, missing and extra members, and primitives. "resolveMaterial deduplicates identical definitions across models regardless of order and refuses absent or conflicting ids" in `src/render/AutoMovieGeometryRenderMaterial.test.ts` accepts any thrown error. The test stage has to hold the message and its first model against a fully sorted control. These cases have not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One lookup reads each declaration once, builds no table and keeps nothing. Several IDs are the work of `prepareRenderMaterialTable.ts`, which `buildMaterialLibrary.ts` prepares once per library. An edited, added or removed declaration is seen by the next call, because no earlier answer is retained. No geometry is built.

- satisfied: true

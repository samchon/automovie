# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.alphaMode

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`alphaMode`, `renderAlphaMode`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `alphaMode` (src/render/AutoMovieGeometryRenderMaterial.ts:13) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`alphaMode`, `renderAlphaMode`) was read in full. Method: the stated default, blend below opacity 1. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across opaque, sub-unit opacity (`blend`), and explicit `mask` modes.

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.defaultMaterial

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `defaultMaterial` holds 46 declarations (477 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryRenderMaterial.ts:20 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `defaultMaterial` holds 46 declarations (477 lines) and was not read in full. 2 of 46 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/color-transfer/srgbColor/srgbHexToLinearColor.ts:34), `255` (src/internal/color-transfer/srgbColor/srgbHexToLinearColor.ts:34), `0.8` (src/internal/physical-material/UNSTATED_LOOK.ts:8), `0.04045` (src/internal/color-transfer/srgbColor/srgbHexToLinearColor.ts:65) (67 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts checking valid bounded linear baseColor, metallic, and roughness fields.

- satisfied: true

# src/render/AutoMovieGeometryRenderMaterial.ts#AutoMovieGeometryRenderMaterial.resolveMaterial

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`resolveMaterial`, `resolveRenderMaterial`, `resolveRenderMaterialCandidates`, `sameRenderMaterialRecord`, `compareCodeUnits`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `resolveMaterial` (src/render/AutoMovieGeometryRenderMaterial.ts:34) is decided solely by its arguments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`resolveMaterial`, `resolveRenderMaterial`, `resolveRenderMaterialCandidates`, `sameRenderMaterialRecord`, `compareCodeUnits`) was read in full. Method: deterministic UTF-16 code-unit sorting of matching model candidates with recursive property-order-independent structural equality; missing or conflicting definitions throw `Error`. It holds no constant beyond 0 to 1, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across matching reordered records, missing ids (throws), and conflicting definitions across models (throws).

- satisfied: true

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

The call closure (`defaultMaterial`, `defaultRenderMaterial`, `UNSTATED_LOOK`, `srgbHexToLinearColor`, `srgbChannelToLinear`, `linearColorToSrgbHex`, `srgbHexChannel`, `linearChannelToSrgb`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `defaultMaterial` (src/render/AutoMovieGeometryRenderMaterial.ts:20) is a neutral unmeasured fallback look (`#808080`, metallic `0`, roughness `0.8`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`defaultMaterial`, `defaultRenderMaterial`, `UNSTATED_LOOK`, `srgbHexToLinearColor`, `srgbChannelToLinear`, `linearColorToSrgbHex`, `srgbHexChannel`, `linearChannelToSrgb`, `powBinary64`) was read in full. Method: IEC 61966-2-1:1999 sRGB electro-optical transfer function (`0.04045`, `12.92`, `0.055`, `1.055`, `2.4`, 8-bit base-16 `0..255` quantization) cited in src/internal/color-transfer/srgbColor/srgbHexToLinearColor.ts:56-65, applied to the documented neutral unstated fallback `#808080` and roughness `0.8` in src/internal/physical-material/UNSTATED_LOOK.ts:1-9 (with no iteration limit).

- satisfied: true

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

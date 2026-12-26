# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.autoMovieRenderDigest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieRenderDigest`, `digestRenderText`, `encodeUtf8Bytes`, `digestSha256Bytes`, `compressUint8Block`, `SHA256_INITIAL_STATE`, `SHA256_ROUND_CONSTANTS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieRenderDigest` (src/render/AutoMovieGeometryRenderTarget.ts:41) is decided solely by its text argument.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieRenderDigest`, `digestRenderText`, `encodeUtf8Bytes`, `digestSha256Bytes`, `compressUint8Block`, `SHA256_INITIAL_STATE`, `SHA256_ROUND_CONSTANTS`) was read in full. Method: UTF-8 encoding followed by SHA-256 cited to NIST FIPS PUB 180-4 in src/internal/picture-encoding/digestSha256Bytes.ts:10-18, formatted as `sha256:` plus 64 lowercase hex digits. Applies to any string with no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts checking the empty-string FIPS 180-4 digest.

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.autoMovieRenderHash32

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieRenderHash32`, `hashRenderId32`, `encodeUtf8Bytes`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieRenderHash32` (src/render/AutoMovieGeometryRenderTarget.ts:46) is decided solely by its text argument.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieRenderHash32`, `hashRenderId32`, `encodeUtf8Bytes`) was read in full. Method: 32-bit FNV-1a over UTF-8 bytes cited to Fowler, Noll, Vo & Eastlake (`draft-eastlake-fnv-17`) in src/internal/render-id-encoding/hashRenderId32.ts:3-25 with standard offset basis `0x811c9dc5` and prime `16777619 = 2^24 + 2^8 + 2^7 + 2^4 + 2^1 + 1`, plus UTF-8 encoding widths. Applies to any string with no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts against the standard FNV-1a vectors for `""` (`0x811c9dc5`) and `"a"` (`0xe40c292c`).

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.autoMovieRenderTargetAssets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieRenderTargetAssets`, `renderTargetAssets`, `compareCodeUnits`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieRenderTargetAssets` (src/render/AutoMovieGeometryRenderTarget.ts:51) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieRenderTargetAssets`, `renderTargetAssets`, `compareCodeUnits`) was read in full. Method: ordering by UTF-16 code units. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts verifying UTF-16 code-unit sorting of asset path entries.

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.autoMovieRenderTargetSummary

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieRenderTargetSummary`, `renderTargetSummary`, `compareRenderTarget`, `isRecord`, `canonicalize`, `assertScalarString`, `enterCanonicalContainer`, `compareCodeUnits`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieRenderTargetSummary` (src/render/AutoMovieGeometryRenderTarget.ts:58) is decided solely by its `reported` and `current` target records.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieRenderTargetSummary`, `renderTargetSummary`, `compareRenderTarget`, `isRecord`, `canonicalize`, `assertScalarString`, `enterCanonicalContainer`, `compareCodeUnits`) was read in full. Method: structural diff over RFC 8785 canonical JSON with UTF-16 scalar validation (`0xD800..0xDFFF`, Unicode Standard §3.9) and UTF-16 code-unit sorting cited in src/internal/render-target/renderTargetSummary.ts:8-13 and src/internal/canonical-json/canonicalize.ts:6-12. Cyclic or non-scalar values throw `AutoMovieGeometryCanonicalJsonError`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts checking that both reported and current target digests appear in the summary line.

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.compareAutoMovieRenderIds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compareAutoMovieRenderIds`, `compareCodeUnits`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `compareAutoMovieRenderIds` (src/render/AutoMovieGeometryRenderTarget.ts:71) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compareAutoMovieRenderIds`, `compareCodeUnits`) was read in full. Method: ordering by UTF-16 code units. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across ascending, descending, and equal string pairs.

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.compareAutoMovieRenderTarget

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compareAutoMovieRenderTarget`, `compareRenderTarget`, `isRecord`, `canonicalize`, `assertScalarString`, `enterCanonicalContainer`, `compareCodeUnits`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `compareAutoMovieRenderTarget` (src/render/AutoMovieGeometryRenderTarget.ts:84) is decided solely by its `reported` and `current` target records.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compareAutoMovieRenderTarget`, `compareRenderTarget`, `isRecord`, `canonicalize`, `assertScalarString`, `enterCanonicalContainer`, `compareCodeUnits`) was read in full. Method: structural diff over RFC 8785 canonical JSON with UTF-16 scalar validation (`0xD800..0xDFFF`, Unicode Standard §3.9) and UTF-16 code-unit drift ordering cited in src/internal/render-target/compareRenderTarget.ts:11-16. Cyclic or non-scalar values throw `AutoMovieGeometryCanonicalJsonError`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across identical targets (`fresh: true`) and differing widths (`fresh: false` with drift list).

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.sealAutoMovieRenderTarget

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sealAutoMovieRenderTarget`, `sealRenderTarget`, `canonicalize`, `assertScalarString`, `enterCanonicalContainer`, `digestRenderText`, `encodeUtf8Bytes`, `digestSha256Bytes`, `SHA256_DIGEST_PATTERN`, `compareCodeUnits`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `sealAutoMovieRenderTarget` (src/render/AutoMovieGeometryRenderTarget.ts:102) is decided solely by its renderer, settings, assets and texture digest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sealAutoMovieRenderTarget`, `sealRenderTarget`, `canonicalize`, `assertScalarString`, `enterCanonicalContainer`, `digestRenderText`, `encodeUtf8Bytes`, `digestSha256Bytes`, `SHA256_DIGEST_PATTERN`, `compareCodeUnits`) was read in full. Method: validation of positive safe-integer dimensions, positive finite ratios/exposure and 64-hex SHA-256 digests, UTF-16 code-unit asset sorting, RFC 8785 canonical JSON serialization, and NIST FIPS PUB 180-4 SHA-256 digesting cited in src/internal/render-target/sealRenderTarget.ts:14-20. Invalid fields, duplicates, or malformed digests throw `Error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts sealing distinct render target configurations and verifying digest change.

- satisfied: true

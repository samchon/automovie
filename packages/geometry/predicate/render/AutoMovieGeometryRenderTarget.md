# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.autoMovieRenderDigest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `autoMovieRenderDigest` holds 8 declarations (1383 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryRenderTarget.ts:41 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `autoMovieRenderDigest` holds 8 declarations (1383 lines) and was not read in full. 0 of 8 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/picture-encoding/digestSha256Bytes.ts:16), `6` (src/internal/picture-encoding/digestSha256Bytes.ts:18), `9` (src/internal/picture-encoding/digestSha256Bytes.ts:26), `64` (src/internal/picture-encoding/digestSha256Bytes.ts:26) (146 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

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

Unproven. The call closure of `autoMovieRenderTargetSummary` holds 11 declarations (371 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryRenderTarget.ts:58 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `autoMovieRenderTargetSummary` holds 11 declarations (371 lines) and was not read in full. 0 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0xd800` (src/internal/canonical-json/assertScalarString.ts:9), `0xdbff` (src/internal/canonical-json/assertScalarString.ts:9), `0xdc00` (src/internal/canonical-json/assertScalarString.ts:16), `0xdfff` (src/internal/canonical-json/assertScalarString.ts:16). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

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

Unproven. The call closure of `compareAutoMovieRenderTarget` holds 10 declarations (357 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryRenderTarget.ts:84 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compareAutoMovieRenderTarget` holds 10 declarations (357 lines) and was not read in full. 0 of 10 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0xd800` (src/internal/canonical-json/assertScalarString.ts:9), `0xdbff` (src/internal/canonical-json/assertScalarString.ts:9), `0xdc00` (src/internal/canonical-json/assertScalarString.ts:16), `0xdfff` (src/internal/canonical-json/assertScalarString.ts:16). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across identical targets (`fresh: true`) and differing widths (`fresh: false` with drift list).

- satisfied: true

# src/render/AutoMovieGeometryRenderTarget.ts#AutoMovieGeometryRenderTarget.sealAutoMovieRenderTarget

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sealAutoMovieRenderTarget` holds 16 declarations (1714 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryRenderTarget.ts:102 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sealAutoMovieRenderTarget` holds 16 declarations (1714 lines) and was not read in full. 0 of 16 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/picture-encoding/digestSha256Bytes.ts:16), `6` (src/internal/picture-encoding/digestSha256Bytes.ts:18), `9` (src/internal/picture-encoding/digestSha256Bytes.ts:26), `64` (src/internal/picture-encoding/digestSha256Bytes.ts:26) (146 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts sealing distinct render target configurations and verifying digest change.

- satisfied: true

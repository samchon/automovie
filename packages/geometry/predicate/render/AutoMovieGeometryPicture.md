# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.digestAutoMovieBytes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `digestAutoMovieBytes` holds 6 declarations (1333 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryPicture.ts:37 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `digestAutoMovieBytes` holds 6 declarations (1333 lines) and was not read in full. 0 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/picture-encoding/digestSha256Bytes.ts:16), `6` (src/internal/picture-encoding/digestSha256Bytes.ts:18), `9` (src/internal/picture-encoding/digestSha256Bytes.ts:26), `64` (src/internal/picture-encoding/digestSha256Bytes.ts:26) (136 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 8 test file(s) name `digestAutoMovieBytes` (packages/exchange/src/internal/delivery/admission/exportAdmission.test.ts, packages/exchange/src/internal/delivery/gltf/exportStagedScene.test.ts, packages/render/src/internal/capture-evidence/openCaptureJournal.test.ts and 5 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/render/AutoMovieGeometryPicture.ts:37 and name it here.

- satisfied: false

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.encodeAutoMoviePng

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `encodeAutoMoviePng` holds 17 declarations (314 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryPicture.ts:68 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `encodeAutoMoviePng` holds 17 declarations (314 lines) and was not read in full. 3 of 17 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x7fffffff` (src/internal/picture-encoding/encodePng.ts:21), `4` (src/internal/picture-encoding/encodePng.ts:25), `65535` (src/internal/picture-encoding/encodePng.ts:38), `5` (src/internal/picture-encoding/encodePng.ts:39) (57 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 6 test file(s) name `encodeAutoMoviePng` (packages/exchange/src/internal/delivery/gltf/exportGeometry.test.ts, packages/exchange/src/internal/delivery/gltf/exportStagedScene.test.ts, packages/exchange/src/internal/delivery/gltf/prepareGltfBatch.test.ts and 3 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/render/AutoMovieGeometryPicture.ts:68 and name it here.

- satisfied: false

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.isRawSha256

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`isRawSha256`, `isRawSha256`, `SHA256_DIGEST_PATTERN`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `isRawSha256` (src/render/AutoMovieGeometryPicture.ts:18) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`isRawSha256`, `isRawSha256`, `SHA256_DIGEST_PATTERN`) was read in full. Method: the named encodings UTF-8 and SHA-256, whose widths are their definitions. Its numerals above 3 are those of that definition: `64` (src/internal/picture-encoding/isRawSha256.ts:9).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `isRawSha256` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/render/AutoMovieGeometryPicture.ts:18 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.utf8Bytes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`utf8Bytes`, `encodeUtf8Bytes`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `utf8Bytes` (src/render/AutoMovieGeometryPicture.ts:75) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`utf8Bytes`, `encodeUtf8Bytes`) was read in full. Method: the named encodings UTF-8 and SHA-256, whose widths are their definitions. Its numerals above 3 are those of that definition: `0xd800` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:14), `0xdbff` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:14), `0xdc00` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:17), `0xdfff` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:17), `0x10000` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:18).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `utf8Bytes` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/render-id-encoding/encodeUtf8Bytes.test.ts). Repair: add a test of src/render/AutoMovieGeometryPicture.ts:75 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

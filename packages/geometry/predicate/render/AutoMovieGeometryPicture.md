# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.digestAutoMovieBytes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`digestAutoMovieBytes`, `digestSha256Bytes`, `compressUint8Block`, `SHA256_INITIAL_STATE`, `SHA256_ROUND_CONSTANTS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `digestAutoMovieBytes` (src/render/AutoMovieGeometryPicture.ts:37) is decided solely by the input byte array.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`digestAutoMovieBytes`, `digestSha256Bytes`, `compressUint8Block`, `SHA256_INITIAL_STATE`, `SHA256_ROUND_CONSTANTS`) was read in full. Method: SHA-256 cited to NIST FIPS PUB 180-4 §§4.2.2, 5.1.1, 5.3.3, 6.2 in src/internal/picture-encoding/digestSha256Bytes.ts:10-18, using the standard 8 initial state words (`SHA256_INITIAL_STATE`), 64 round constants (`SHA256_ROUND_CONSTANTS`), 64-byte block padding (`0x80` + 64-bit bit length), and lowercase hexadecimal formatting prefixed by `sha256:`. Applies to any byte sequence with no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on empty bytes (FIPS 180-4 vector `e3b0c442...`) and non-empty UTF-8 byte payloads.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.encodeAutoMoviePng

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`encodeAutoMoviePng`, `encodePng`, `crc32Range`, `CRC32_TABLE`, `PNG_CHANNEL_COLOUR_TYPES`, `PNG_SIGNATURE`, `writeUint32BigEndian`, `encodeBase64`, `appendTail`, `BASE64_ALPHABET`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `encodeAutoMoviePng` (src/render/AutoMovieGeometryPicture.ts:68) is decided solely by image dimensions, channel count and pixel bytes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`encodeAutoMoviePng`, `encodePng`, `crc32Range`, `CRC32_TABLE`, `PNG_CHANNEL_COLOUR_TYPES`, `PNG_SIGNATURE`, `writeUint32BigEndian`, `encodeBase64`, `appendTail`, `BASE64_ALPHABET`) was read in full. Method: W3C PNG Second Edition / ISO/IEC 15948 §§5, 11.2, Annex D (`0x7fffffff` max dimension, filter type 0, slice-by-8 CRC-32 polynomial `0xEDB88320`), RFC 1950 zlib/Adler-32 (`65521` modulus, `5552` `NMAX`), RFC 1951 §3.2.4 stored deflate blocks (`65535` bytes), and RFC 4648 §4 Base64 cited in src/internal/picture-encoding/encodePng.ts:13-22. Invalid dimensions, channels outside 1..4, or mismatched byte length throw `Error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across 1-, 2-, 3-, and 4-channel images and invalid dimension/buffer-length rejections.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.isRawSha256

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`isRawSha256`, `isRawSha256`, `SHA256_DIGEST_PATTERN`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `isRawSha256` (src/render/AutoMovieGeometryPicture.ts:18) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`isRawSha256`, `isRawSha256`, `SHA256_DIGEST_PATTERN`) was read in full. Method: the named encodings UTF-8 and SHA-256, whose widths are their definitions. Its numerals above 3 are those of that definition: `64` (src/internal/picture-encoding/isRawSha256.ts:9).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across valid 64-hex digests and rejected uppercase, prefixed, short, and non-string inputs.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.utf8Bytes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`utf8Bytes`, `encodeUtf8Bytes`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `utf8Bytes` (src/render/AutoMovieGeometryPicture.ts:75) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`utf8Bytes`, `encodeUtf8Bytes`) was read in full. Method: the named encodings UTF-8 and SHA-256, whose widths are their definitions. Its numerals above 3 are those of that definition: `0xd800` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:14), `0xdbff` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:14), `0xdc00` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:17), `0xdfff` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:17), `0x10000` (src/internal/render-id-encoding/encodeUtf8Bytes.ts:18).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across ASCII, 2-byte UTF-8, 4-byte surrogate pairs, and lone surrogate replacement with U+FFFD.

- satisfied: true

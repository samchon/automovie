# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.isRawSha256

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isRawSha256` delegates to `src/internal/capture-stills/isSha256Digest.ts#isSha256Digest`, admitting only exactly 64 lowercase hexadecimal characters for raw stored-file digests. It rejects uppercase, prefixed and non-string values uniformly and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the admission boolean for a raw digest string is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The raw-digest spelling rule is centralized in one validator used by stored capture records.
- Numerical decisions: No numerical decision is made beyond exact character-set and length checks.
- Approximation: Matching is exact; no normalization or case folding is applied.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The check is stateless and allocates no cache beyond a transient match.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.digestAutoMovieBytes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`digestAutoMovieBytes` delegates to `src/internal/picture-encoding/digestSha256Bytes.ts#digestSha256Bytes`, computing `sha256:` plus lowercase hexadecimal for the supplied bytes in synchronous pure TypeScript. It handles any byte sequence and computes no shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prefixed SHA-256 digest of the bytes is produced.
- Shape construction: No shape is constructed; input bytes are consumed in one pass.
- Spatial queries: No spatial query is performed.
- Coupling: Padding, block processing and finalization are coupled in the transform to produce the FIPS 180-4 digest.
- Numerical decisions: All hashing arithmetic uses exact 32-bit integer operations with no floating-point tolerance.
- Approximation: No approximation is used; the output matches the standard SHA-256 transform.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function allocates only digest-local buffers per call and retains no state or cached digest table.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.encodeAutoMoviePng

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`encodeAutoMoviePng` delegates to `src/internal/picture-encoding/encodePng.ts#encodePng`, encoding raw 8-bit pixels as a PNG with stored deflate blocks and padded base64 for any admitted width, height and channel count. It validates dimensions and buffer length and computes no geometric shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the base64 PNG text for the supplied pixels is produced.
- Shape construction: No shape is constructed; scanlines with filter byte zero are emitted for each admissible channel layout.
- Spatial queries: No spatial query is performed.
- Coupling: Chunk lengths, CRC-32 values and Adler-32 checksums are coupled to the exact emitted bytes so the PNG stays valid.
- Numerical decisions: Integer chunk lengths, CRCs, Adler sums and stored block splits use exact integer arithmetic; invalid dimensions or buffer length throw.
- Approximation: The encoder uses uncompressed stored blocks by design; pixels are emitted exactly with no lossy or lossless compression approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call builds its own PNG buffer once from the input and keeps no cache; repeated calls with equal pixels produce identical text.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.utf8Bytes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`utf8Bytes` delegates to `src/internal/render-id-encoding/encodeUtf8Bytes.ts#encodeUtf8Bytes`, encoding any string to UTF-8 bytes while replacing lone surrogates with U+FFFD. It allocates per call and performs no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the UTF-8 byte list is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Code-point decoding and UTF-8 byte emission are coupled in one pass so surrogate replacement and multi-byte encoding agree.
- Numerical decisions: Code-point arithmetic is exact integer math with no tolerance.
- Approximation: Lone surrogates are replaced by U+FFFD as specified; all other code points encode exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function allocates a fresh byte list per call with no retained state or cache.

- satisfied: true

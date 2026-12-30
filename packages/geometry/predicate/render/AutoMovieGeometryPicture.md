# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.isRawSha256

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns admitting canonical 64-lowercase-hex raw SHA-256 file digests (rejecting uppercase, `sha256:` prefixes, and non-strings) in `src/internal/picture-encoding/isRawSha256.ts` so stored delivery digests have one canonical spelling across packages.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; constant-time type and 64-char hex check with zero allocations.
- Shape construction: Reviewed and inapplicable; string validator.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and inapplicable; character-range validation.
- Approximation: Reviewed and inapplicable; exact format predicate.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless predicate with no caches.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.digestAutoMovieBytes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns synchronous pure-TypeScript FIPS 180-4 SHA-256 digesting (`sha256:<64 hex>`) in `src/internal/picture-encoding/digestSha256Bytes.ts` so both Node and browser viewer bundles compute identical content identities without depending on `node:crypto` or async `SubtleCrypto`.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; reads whole 64-byte blocks straight from `bytes` without copying the full buffer, copying only the final 1 or 2 padded blocks.
- Shape construction: Reviewed and inapplicable; cryptographic hash function.
- Spatial queries: Reviewed and inapplicable; sequential block transform.
- Coupling: Reviewed and applied via standard FIPS 180-4 64-round compression over 32-bit `>>> 0` arithmetic.
- Numerical decisions: Reviewed; exact 32-bit unsigned modular arithmetic matching `node:crypto` `createHash("sha256")`; NIST/Node parity
- Approximation: Reviewed and inapplicable; exact FIPS 180-4 specification.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no cross-call caches; reads `bytes` read-only without copying full inputs.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.encodeAutoMoviePng

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns pure-TypeScript deterministic 8-bit PNG + RFC 4648 base64 encoding (without `Buffer` or `btoa`) in `src/internal/picture-encoding/encodePng.ts` for procedurally generated model images across Node and browser environments.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; validates `width`, `height`, `channels` (`1..4`), and `pixels.length` up front before allocating the PNG byte buffer, using stored deflate blocks (`<= 65535` bytes) with filter type `0`, Adler-32, and CRC-32 so encoding runs in linear `O(N)` time as a pure deterministic function of pixels.
- Shape construction: Reviewed and inapplicable; raster image encoding.
- Spatial queries: Reviewed and inapplicable; linear scanline serialization.
- Coupling: Reviewed and applied in closed form per W3C PNG, RFC 1950/1951, and RFC 4648.
- Numerical decisions: Reviewed; exact integer checksums (CRC-32, Adler-32) and length validation; round-trip decode
- Approximation: Reviewed and inapplicable; lossless 8-bit PNG encoding.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no mutable caches; reads `pixels` read-only and returns deterministic base64 output.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.utf8Bytes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic pure-TypeScript UTF-8 encoding (replacing lone UTF-16 surrogates with `U+FFFD`) in `src/internal/render-id-encoding/encodeUtf8Bytes.ts` for cross-environment hashing and canonical content digests.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; single linear scan over UTF-16 code units producing exact UTF-8 byte values.
- Shape construction: Reviewed and inapplicable; text encoding.
- Spatial queries: Reviewed and inapplicable; sequential string scan.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed; exact surrogate-pair decoding and `U+FFFD` replacement for lone surrogates previously verified directly in `src/render/AutoMovieGeometryPicture.test.ts` (earlier result `4/4`).
- Approximation: Reviewed and inapplicable; exact RFC 3629 UTF-8 encoding.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no caches.

Earlier checks passed in `src/render/AutoMovieGeometryPicture.test.ts` (earlier results, `4/4` focused and 6354/6354 across Geometry).

- satisfied: true

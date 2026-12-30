# src/text/AutoMovieGeometryTextDigest.ts#AutoMovieGeometryTextDigest.sha256

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns synchronous pure-TypeScript SHA-256 digesting of UTF-8 text (`sha256:<64 lowercase hex>`) in `src/internal/render-id-encoding/digestRenderText.ts` so browser viewers and Node hosts share one identity without `node:crypto` or caller-specific rules. Earlier checks passed against FIPS 180-4 test vectors and `node:crypto` across 2/55/56/63/64/65-byte boundaries, multi-byte scalars, surrogate pairs, and lone surrogates (`U+FFFD`) in `src/text/AutoMovieGeometryCanonicalJson.test.ts` (earlier result `2/2`, Geometry baseline 6354/6354).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `digestRenderText.ts:8` and `digestSha256Bytes.ts:14`: passes `encodeUtf8Bytes(text)` directly to `digestSha256Bytes(bytes: ArrayLike<number>)` without a redundant `Uint8Array.from(...)` copy, reading whole 64-byte blocks directly from the encoded sequence.
- Shape construction: Reviewed and inapplicable; cryptographic text digest.
- Spatial queries: Reviewed and inapplicable; single-pass byte hashing.
- Coupling: Reviewed and applied via shared `encodeUtf8Bytes` and `digestSha256Bytes`.
- Numerical decisions: Reviewed and applied; 32-bit bitwise rounds normalized with `>>> 0` and lone surrogates replaced with `U+FFFD` matching `node:crypto` UTF-8 exactly (`AutoMovieGeometryCanonicalJson.test.ts`, earlier result `2/2`).
- Approximation: Reviewed and inapplicable; exact FIPS 180-4 SHA-256 digest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; shares `ROUNDS` immutable constant table with zero global, `WeakMap`, input-attached, or argument-passed caches and zero retained spatial, loft, winding, or skin index (`AutoMovieGeometryCanonicalJson.test.ts`, earlier result `2/2`).

- satisfied: true

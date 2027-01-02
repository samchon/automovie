# src/text/AutoMovieGeometryTextDigest.ts#AutoMovieGeometryTextDigest.sha256

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryTextDigest.sha256` delegates to `src/internal/render-id-encoding/digestRenderText.ts#digestRenderText`, returning `sha256:` followed by lowercase hexadecimal for the UTF-8 bytes of any string. Text digesting shared below Render belongs to Geometry, runs synchronously in pure TypeScript, and computes no geometry, volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the SHA-256 identity digest of the supplied text is computed.
- Shape construction: No shape is constructed; the UTF-8 bytes are fed once to the digest transform.
- Spatial queries: No spatial query is performed.
- Coupling: UTF-8 encoding and hashing are held by the same helper chain so node and browser produce one spelling.
- Numerical decisions: All integer arithmetic is fixed-width 32-bit with exact finalization; no tolerance is involved.
- Approximation: No approximation is used; the transform implements the FIPS 180-4 digest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The wrapper keeps no state or cache and allocates only what the digest helper needs; each call digests its own input independently.

- satisfied: true

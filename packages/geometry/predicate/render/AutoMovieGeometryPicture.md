# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.isRawSha256

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the spelling of a stored file digest, 64 lowercase hexadecimal digits without the `sha256:` scheme, because it owns digests and the readers of capture records. `src/internal/capture-stills/isSha256Digest.ts` decides it for any value, and nothing of the file enters. The capture readers `readStill.ts`, `readRetainedCaptureFrames.ts`, `readStoredWorldRootSource.ts` and `readRetainedVideoClock.ts` use the same function. Film's `src/internal/check-judging/judgeControls.ts` asks it for each frame of a control record.

"isRawSha256 admits exactly 64 lowercase hex digits and rejects prefixed, uppercase, short, and non-string values" in `src/render/AutoMovieGeometryPicture.test.ts` states the grammar, and "admits 64 lowercase hex digits only" in `src/internal/capture-stills/readStoredWorldRoot.test.ts` covers the shared helper. Neither has run since the two former implementations were joined, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The answer is one boolean, so only the type and the characters are read. No digest is computed.
- Shape construction: Reviewed and inapplicable. The input is text and no shape exists.
- Spatial queries: Reviewed and inapplicable. No position is searched.
- Coupling: Reviewed and inapplicable. One value decides its own answer.
- Numerical decisions: Reviewed and inapplicable. The grammar compares characters and no number is rounded.
- Approximation: Reviewed and inapplicable. The grammar is exact. An uppercase spelling of the same number is refused, because a stored digest has one spelling.

The expression is anchored at both ends without the flag `m`, so a line break at the end is refused too, and at most 65 characters are read. The test stage has to add 65 digits and a trailing line break.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call reads its own argument and keeps nothing. Film asks once for each frame digest. One check costs less than looking up an earlier answer.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.digestAutoMovieBytes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the synchronous SHA-256 of FIPS 180-4 in `src/internal/picture-encoding/digestSha256Bytes.ts`, because the viewer's browser bundle has no `node:crypto` and `SubtleCrypto` is asynchronous. Compiler, Exchange, Film, Human, Kinematics and Render call it for content identities, among them `packages/exchange/src/internal/motion-import/digestContent.ts` and `packages/kinematics/src/internal/staging-reading/digestRig.ts`. It receives bytes and knows nothing of what they describe.

"digestAutoMovieBytes matches node:crypto SHA-256 across empty, 55/56/63/64/65-byte boundaries without mutating input" in `src/render/AutoMovieGeometryPicture.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller asks for one digest. N bytes need floor((N + 8) / 64) + 1 compressions. Each byte is read once and none is copied into another buffer.
- Shape construction: Reviewed and inapplicable. The input is a byte sequence.
- Spatial queries: Reviewed and inapplicable. Blocks are read in order, and none can be left out.
- Coupling: Reviewed and applied. Every block depends on the state left by the one before it, so the blocks form one sequence. The majority term of a round reuses the exclusive-or of the round before.
- Numerical decisions: Reviewed and applied. State and schedule are 32-bit words in `Int32Array`, and each sum returns to 32 bits by `| 0`. Partial sums stay far below 2⁵³ and are exact. The bit length is written as two words from `Math.floor(length / 0x20000000)` and `length << 3`.
- Approximation: Reviewed and inapplicable. The result is the exact digest.

`src/internal/picture-encoding/digestSha256Bytes.test.ts` holds "matches the FIPS 180-4 example digests", "agrees with node:crypto at every length of the last blocks, through a view's own window" and "reads each byte once". The upper length word is not zero from 2²⁹ bytes on. By the source it is the quotient of the length by 2²⁹, which is the bit length divided by 2³². The test stage has to add that word without allocating such a buffer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call owns its state and its 64 schedule words and shares only the round constants, which nothing writes. It keeps no digest of an earlier input. A caller that meets one array several times names it by its digest within its request, as `src/internal/model-lod/prepareCertifiedModelLod.ts` and Exchange's `digestContent.ts` do. An edit of the bytes between two calls gives a new digest, because nothing is remembered.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.encodeAutoMoviePng

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the PNG and base64 text of an image that code generates together with a model. `src/internal/picture-encoding/encodePng.ts` uses neither `Buffer` nor `btoa`, so Node and browsers give the same bytes. Two unrelated pictures of Human ask for it: `src/internal/skin-appearance/paintHumanTexture.ts` with two or three channels of skin and eyes, and `src/internal/appearance-model/carryHumanHairPicture.ts` with four channels of hair. The encoder decides no picture content.

"encodeAutoMoviePng encodes 1-4 channel PNGs deterministically and refuses invalid dimensions, channels, or buffer length" in `src/render/AutoMovieGeometryPicture.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller asks for a valid file, not a small one, so no compression is computed. Dimensions, channels and buffer length are checked before the output is allocated.
- Shape construction: Reviewed and inapplicable. The input is a pixel raster.
- Spatial queries: Reviewed and inapplicable. Every pixel enters the file in row order.
- Coupling: Reviewed and applied. The file size follows from the dimensions, so one buffer takes signature, chunks and stored deflate blocks. The Adler-32 needs the filtered bytes alone, and the CRC-32 of the data chunk needs that checksum too, so they follow in that order.
- Numerical decisions: Reviewed and applied. Both checksums are integers. The Adler-32 sums are reduced after at most 5552 bytes, before they can pass 2³², and the CRC-32 reads eight bytes per step from `CRC32_TABLE.ts`.
- Approximation: Reviewed and inapplicable. The stored blocks hold the pixels themselves, and the file is lossless.

The work is linear in the bytes of the raster. `src/internal/picture-encoding/encodePng.test.ts` decodes the pixels in "encodes multi-block and Adler-NMAX boundary streams with exact CRC, inflate, BFINAL, file length, and single-pass reads" and compares whole files in "slice-by-8 CRC-32 and 4-byte Adler-32 match full reference PNG bytes across channels, residues 0..7, and window boundaries".

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call owns its output buffer and reads the pixels through views without a copy per row. Only the constant checksum table outlives it. Its callers hold the encoded text. `paintHumanTexture.ts` encodes under an id that digests everything the picture was drawn from, and skips the encoder where the same id is present or retained from an earlier paint. `prepareHumanAppearanceModel.ts` keeps the pictures of hair bindings until their geometry, shades or dye change, and those of a scalp in its prepared record.

- satisfied: true

# src/render/AutoMovieGeometryPicture.ts#AutoMovieGeometryPicture.utf8Bytes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the UTF-8 bytes of a text for digests that must agree between Node and browsers. `src/internal/render-id-encoding/encodeUtf8Bytes.ts` gives them. Film's `src/internal/check-judging/judgeControls.ts` passes a list of frame digests, its `src/internal/film-sound/mixFilm.ts` a cue name, and Exchange's `src/internal/motion-import/digestContent.ts` a canonical record. The function gives the text no meaning.

"utf8Bytes encodes ASCII, multi-byte scalars, surrogate pairs, and lone surrogates (U+FFFD) identically to Buffer.from" in `src/render/AutoMovieGeometryPicture.test.ts` covers the public call. It has not run on the present source, and no independent review has taken place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller asks for the bytes in order. One loop over the text writes them.
- Shape construction: Reviewed and inapplicable. The input is text.
- Spatial queries: Reviewed and inapplicable. No position is searched.
- Coupling: Reviewed and applied. Two surrogate halves form one scalar and are read together. Every other character stands alone.
- Numerical decisions: Reviewed and applied. The one, two, three and four byte ranges are decided by integer comparisons of the scalar value.
- Approximation: Reviewed and applied. A lone surrogate has no UTF-8 form and becomes U+FFFD, as in the platform encoder. Two texts that differ only in lone surrogates therefore give the same bytes.

`src/internal/render-id-encoding/encodeUtf8Bytes.test.ts` holds "encodes all four byte widths in the original string order" and "matches the platform replacement policy for unpaired surrogates". The test stage has to add the scalars on both sides of each width: 0x7F and 0x80, 0x7FF and 0x800, 0xFFFF and 0x10000.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each caller encodes a text once and passes the bytes straight to a digest or a hash. `digestContent.ts` replaces long number lists by their digests first, so the encoded text stays short. Each call returns a new array and keeps nothing. The public type is a plain array of numbers, which takes more memory than a byte buffer for as long as one digest lasts.

- satisfied: true

# src/text/AutoMovieGeometryTextDigest.ts#AutoMovieGeometryTextDigest.sha256

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/render-id-encoding/digestRenderText.ts` gives `sha256:` and 64 lowercase hexadecimal digits for a text. Compiler, Exchange, Film, Kinematics and Render name records by it. It is synchronous and imports no host module, so a browser viewer and a Node host take the same identity. It reads the text alone and knows no record type. `src/text/AutoMovieGeometryCanonicalJson.test.ts#Canonical JSON v2 has one implementation and one identity on every runtime` compares digests with published ones and with the host's own implementation. It passes on the present source.

The source settles this answer. The cases of the consumers have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The digest needs every byte once. `encodeUtf8Bytes` forms the bytes and `digestSha256Bytes` reads whole blocks from them without a second copy.
- Shape construction: Not applicable to text.
- Spatial queries: Not applicable to text.
- Coupling: Reviewed. The byte encoding and the block digest are shared with the other identities of Geometry.
- Numerical decisions: Reviewed. All arithmetic is on 32-bit words. A surrogate without its partner becomes U+FFFD, as the host's encoder does. `src/internal/render-id-encoding/encodeUtf8Bytes.test.ts#matches the platform replacement policy for unpaired surrogates` compares that rule.
- Approximation: Not applicable. The digest is the SHA-256 of FIPS 180-4 without shortening.

A text of N bytes costs at most (N + 72) / 64 blocks of 64 rounds. The public case compares lengths on both sides of a block boundary. The source compresses each whole block once and the tail in one block, or in two where it leaves less than nine bytes, which is the least that the padding of FIPS 180-4 admits.

`src/text/AutoMovieGeometryTextDigest.test.ts#digests texts of every scalar width and length as the host does` compares 200 lengths of mixed widths and lone surrogates with the host's own implementation. A wrong byte, a lost tail or a length counted in code units changes the digest. `src/text/AutoMovieGeometryTextDigest.test.ts#takes the words of one block and one state whatever the length of the text` allows 72 words for 6400 and 12800 bytes, which a digest over a padded copy of its message exceeds. `src/internal/picture-encoding/digestSha256Bytes.test.ts#reads each byte once` counts one read for each byte.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the constant words of the rounds are shared. Each call owns its bytes and state, and nothing is retained, so an edit and its undo are digested afresh. A caller that needs one digest twice keeps the digest.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

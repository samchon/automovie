/**
 * A font the production synthesizes in its own code. Its provenance is the
 * code that makes it, fixed by the digest of the bytes it produced, as
 * `IAutoMovieImage` carries code-generated PNG bytes.
 */
export interface IAutoMovieFontSourceEmbedded {
  /** Discriminator. */
  kind: "embedded";

  /** Id a text layer's `font` cites, unique among the shot's fonts. */
  id: string;

  /**
   * Standard-alphabet padded base64 (RFC 4648 section 4) of the TrueType
   * bytes, without a `data:` prefix.
   */
  data: string;

  /**
   * `sha256:` and the 64 lowercase hexadecimal digits of the SHA-256 of the
   * decoded bytes; `render` refuses bytes that do not hash to it.
   */
  digest: string;

  /**
   * Nonblank record of the production source file and function that build the
   * bytes, such as `src/fonts/blockFont.ts#blockFont`.
   */
  origin: string;
}

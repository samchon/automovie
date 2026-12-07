import type { IAutoMovieFont } from "@automovie/interface";

import { decodeTrueTypeFont } from "../internal/truetype/decodeTrueTypeFont";

/** Decodes a single TrueType-outline font. */
export namespace AutoMovieIngestFont {
  /**
   * Decodes an uncompressed TrueType sfnt font.
   *
   * Prefers Unicode character map format 12 over 4. Returns closed quadratic
   * contours in font units with optional horizontal format 0 kerning. Skips
   * hinting and checksum verification.
   *
   * @param bytes Complete font bytes, borrowed for the decode.
   * @returns Owned font metrics, glyphs, kerning and available names.
   * @throws On unsupported containers or outlines, malformed required fields,
   *   or a read beyond a declared extent.
   */
  export function decode(bytes: Uint8Array): IAutoMovieFont {
    return decodeTrueTypeFont(bytes);
  }
}

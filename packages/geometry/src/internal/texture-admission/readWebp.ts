import type { IAutoMovieTextureImageFacts } from "@automovie/interface";

import { ascii } from "./ascii";
import { leUint16 } from "./leUint16";
import { leUint24 } from "./leUint24";

/**
 * Read RIFF/WEBP first-chunk dimensions from VP8, VP8L or VP8X prefixes.
 *
 * Each closed header variant owns its fixed offsets and packed bit widths.
 *
 * RIFF/chunk lengths and complete image payloads are not validated.
 *
 * The three supported prefix forms return media/dimensions or null.
 *
 * Fixed bounded prefixes require constant reads and a small facts allocation.
 *
 * Ascii and little-endian owners are shared across variants.
 *
 * No decoder/byte buffer is retained after returning scalar facts.
 */
export function readWebp(
  bytes: Uint8Array,
): IAutoMovieTextureImageFacts | null {
  if (bytes.length < 30) return null;
  if (ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 4) !== "WEBP")
    return null;
  const chunk: string = ascii(bytes, 12, 4);
  if (chunk === "VP8 ") {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a)
      return null;
    return {
      mediaType: "image/webp",
      width: leUint16(bytes, 26) & 0x3fff,
      height: leUint16(bytes, 28) & 0x3fff,
    };
  }
  if (chunk === "VP8L") {
    if (bytes[20] !== 0x2f) return null;
    const packed: number =
      bytes[21]! | (bytes[22]! << 8) | (bytes[23]! << 16) | (bytes[24]! << 24);
    return {
      mediaType: "image/webp",
      width: (packed & 0x3fff) + 1,
      height: ((packed >>> 14) & 0x3fff) + 1,
    };
  }
  if (chunk === "VP8X")
    return {
      mediaType: "image/webp",
      width: leUint24(bytes, 24) + 1,
      height: leUint24(bytes, 27) + 1,
    };
  return null;
}

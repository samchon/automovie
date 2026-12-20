import type { IAutoMovieTextureImageFacts } from "@automovie/interface";

import { SOF_MARKERS } from "./SOF_MARKERS";
import { beUint16 } from "./beUint16";

/**
 * Walk JPEG marker segments to the first admitted SOF marker and extract
 * dimensions.
 *
 * Marker lengths advance one cursor; DRI state governs standalone
 * restart-marker admission.
 *
 * SOF extraction only requires dimension bytes, not a complete valid frame
 * segment or decodable scan payload.
 *
 * Unsupported/truncated marker walks return null and recognized SOF returns
 * header facts.
 *
 * Inspected bytes/marker segments drive linear scanning with constant working
 * state.
 *
 * SOF_MARKERS and endian readers are shared; no byte-identity cache is
 * retained.
 *
 * Only a facts row escapes; no decoded pixel or source buffer is retained.
 */
export function readJpeg(
  bytes: Uint8Array,
): IAutoMovieTextureImageFacts | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let cursor: number = 2;
  let restartInterval: number = 0;
  while (cursor + 1 < bytes.length) {
    if (bytes[cursor] !== 0xff) return null;
    // A marker may be preceded by any number of 0xFF fill bytes.
    let marker: number = bytes[cursor + 1]!;
    while (marker === 0xff) {
      cursor += 1;
      if (cursor + 1 >= bytes.length) return null;
      marker = bytes[cursor + 1]!;
    }
    cursor += 2;
    // Standalone markers carry no length word: restart, TEM, and a second SOI.
    if (marker >= 0xd0 && marker <= 0xd7) {
      if (restartInterval === 0) return null;
      continue;
    }
    if (marker === 0x01 || marker === 0xd8) continue;
    if (cursor + 1 >= bytes.length) return null;
    const length: number = beUint16(bytes, cursor);
    if (length < 2) return null;
    if (marker === 0xdd) {
      if (length !== 4 || cursor + length > bytes.length) return null;
      restartInterval = beUint16(bytes, cursor + 2);
    }
    if (SOF_MARKERS.has(marker)) {
      if (cursor + 6 >= bytes.length) return null;
      return {
        mediaType: "image/jpeg",
        height: beUint16(bytes, cursor + 3),
        width: beUint16(bytes, cursor + 5),
      };
    }
    cursor += length;
  }
  return null;
}

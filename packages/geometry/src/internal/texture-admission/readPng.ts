import type { IAutoMovieTextureImageFacts } from "@automovie/interface";

import * as AutoMovieGeometryTextureAdmissionOperations from "../../operations/AutoMovieGeometryTextureAdmissionOperations";
import { ascii } from "./ascii";
import { beUint32 } from "./beUint32";

const PNG_SIGNATURE = AutoMovieGeometryTextureAdmissionOperations.PNG_SIGNATURE;

/**
 * Read width/height from the24-byte PNG signature/IHDR prefix.
 *
 * Fixed offsets isolate this container's dimension extraction.
 *
 * Chunk length, CRC and pixel payload are not checked, so header facts do not
 * prove a complete PNG.
 *
 * The minimum prefix and media/dimension return versus null are explicit.
 *
 * Eight signature comparisons and fixed field reads take constant work.
 *
 * Shared ascii/beUint32 helpers decode header bytes without a pixel decoder.
 *
 * Only scalar facts escape; the source buffer remains borrowed.
 */
export function readPng(bytes: Uint8Array): IAutoMovieTextureImageFacts | null {
  if (bytes.length < 24) return null;
  if (
    PNG_SIGNATURE.some(
      (byte: number, index: number): boolean => bytes[index] !== byte,
    )
  )
    return null;
  if (ascii(bytes, 12, 4) !== "IHDR") return null;
  return {
    mediaType: "image/png",
    width: beUint32(bytes, 16),
    height: beUint32(bytes, 20),
  };
}

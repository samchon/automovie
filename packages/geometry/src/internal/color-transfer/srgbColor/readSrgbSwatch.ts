import type { IAutoMovieColor } from "@automovie/interface";

import { SRGB_BYTE_TO_LINEAR } from "./SRGB_BYTE_TO_LINEAR";

/** Decode the three display channels, or return null for an invalid swatch. */
export function readSrgbSwatch(hex: string): IAutoMovieColor | null {
  const channels: RegExpExecArray | null = SRGB_HEX_SWATCH.exec(hex);
  if (channels === null) return null;
  return {
    r: SRGB_BYTE_TO_LINEAR[Number.parseInt(channels[1]!, 16)]!,
    g: SRGB_BYTE_TO_LINEAR[Number.parseInt(channels[2]!, 16)]!,
    b: SRGB_BYTE_TO_LINEAR[Number.parseInt(channels[3]!, 16)]!,
    a: 1,
    hex: hex.toLowerCase(),
  };
}

/**
 * The exact `#RRGGBB` swatch form every authored palette string is written in.
 *
 * Three separate capture groups rather than one six-digit run, so a channel is
 * read as a channel instead of a number that happens to be twenty-four bits
 * wide: shifting a parsed integer would put the decode one bug away from the
 * transcription this whole module exists to remove.
 */
const SRGB_HEX_SWATCH: RegExp = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

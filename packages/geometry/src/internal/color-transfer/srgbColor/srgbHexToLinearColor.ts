import { type IAutoMovieColor } from "@automovie/interface";

import { SRGB_BYTE_TO_LINEAR } from "./SRGB_BYTE_TO_LINEAR";

/**
 * Decode one sRGB `#RRGGBB` swatch into the linear color materials are typed
 * in.
 *
 * A hex swatch is display-encoded: its digits are what a monitor is asked to
 * emit, not the energy a shader integrates. Dividing them by 255 and calling
 * the result linear is a transcription, not a conversion, and it lands
 * roughly 2.3x too bright at midtones: `#808080` reads as linear `0.502` when
 * the swatch means linear `0.216`. That transcription is exactly how one
 * production ended up covering a single roof in two colors, because instanced
 * slots decode their palette while a material carrying the same digits did
 * not.
 *
 * The returned `hex` is the argument in lowercase. That is what the decoded
 * triple encodes to, because the round trip is exact for all 256 channel
 * values, so the label a caller stores can never disagree with the numbers
 * beside it.
 *
 * Alpha is `1`: a six-digit swatch is opaque by definition, and a slot where
 * opacity is irrelevant states that by overwriting `a` with `null`.
 */
export function srgbHexToLinearColor(hex: string): IAutoMovieColor {
  const channels: RegExpExecArray | null = SRGB_HEX_SWATCH.exec(hex);
  if (channels === null)
    throw new Error(
      `sRGB color "${hex}" is not one opaque six-digit #RRGGBB swatch.`,
    );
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

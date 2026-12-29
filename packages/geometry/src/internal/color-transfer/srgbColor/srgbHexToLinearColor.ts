import { type IAutoMovieColor } from "@automovie/interface";

import { readSrgbSwatch } from "./readSrgbSwatch";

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
  const color: IAutoMovieColor | null = readSrgbSwatch(hex);
  if (color === null)
    throw new Error(
      `sRGB color "${hex}" is not one opaque six-digit #RRGGBB swatch.`,
    );
  return color;
}

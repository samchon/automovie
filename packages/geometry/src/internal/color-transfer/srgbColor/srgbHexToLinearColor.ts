import { type IAutoMovieColor } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { linearColorToSrgbHex } from "./linearColorToSrgbHex";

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
 * The returned `hex` is re-encoded from the decoded triple rather than copied
 * from the argument, so the label a caller stores can never disagree with the
 * numbers beside it. The round trip is exact for all 256 channel values, and
 * a mixed-case argument comes back normalized.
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
  const decoded: Pick<IAutoMovieColor, "r" | "g" | "b"> = {
    r: srgbChannelToLinear(Number.parseInt(channels[1]!, 16) / 255),
    g: srgbChannelToLinear(Number.parseInt(channels[2]!, 16) / 255),
    b: srgbChannelToLinear(Number.parseInt(channels[3]!, 16) / 255),
  };
  return {
    ...decoded,
    a: 1,
    hex: linearColorToSrgbHex(decoded),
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

/**
 * The sRGB electro-optical transfer function of IEC 61966-2-1.
 *
 * Written with the standard's own constants (`0.04045`, `12.92`, `0.055`,
 * `1.055`, `2.4`, dimensionless on `[0, 1]`) rather than pre-divided
 * approximations, so the repository's decode is answerable to the specification
 * instead of to a renderer's rounding.
 *
 * @reference IEC 61966-2-1:1999, "Multimedia systems and equipment — Colour
 *   measurement and management — Part 2-1: Default RGB colour space — sRGB".
 */
function srgbChannelToLinear(component: number): number {
  return component <= 0.04045
    ? component / 12.92
    : powBinary64((component + 0.055) / 1.055, 2.4);
}

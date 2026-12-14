import { type IAutoMovieColor } from "@automovie/interface";

import { srgbHexChannel } from "../srgbHexChannel";

/**
 * Encode linear RGB as a six-digit sRGB display label.
 *
 * Finite components outside [0, 1] clamp to the display gamut. The result is
 * the eight-bit quantized inverse of {@link srgbHexToLinearColor}.
 *
 * @param color Three finite linear RGB components on the normalized scale.
 * @returns A hash followed by six lowercase hexadecimal digits.
 */
export function linearColorToSrgbHex(
  color: Pick<IAutoMovieColor, "r" | "g" | "b">,
): string {
  return `#${srgbHexChannel(color.r)}${srgbHexChannel(color.g)}${srgbHexChannel(color.b)}`;
}

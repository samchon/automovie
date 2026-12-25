import type { AutoMovieHumanIrisColor } from "@automovie/interface";

import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { decodeHumanSrgb } from "./decodeHumanSrgb";

/**
 * Iris albedo by category: defaults for a person who names a colour, decoded from optical
 * sRGB presets.
 *
 * Light brown takes the brown of the inner ring that all lighter looks share. Hazel pairs a
 * natural olive-brown stroma with a warm amber collarette. Dark brown keeps warm espresso
 * melanin chroma in the stroma and chestnut collarette so radial fibres, collarette and
 * pupil remain distinct at portrait distance under studio lighting. Blue uses a natural
 * optical blue-grey stroma rather than a saturated cyan.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the looks Blue, Brown, Green,
 *   Hazel and Gray, and the inner ring
 */
export const HUMAN_IRIS_PALETTE: Readonly<Record<AutoMovieHumanIrisColor, IHumanIrisPalette>> = {
  blue: look(0.26, 0.38, 0.46),
  gray: look(0.38, 0.4, 0.41),
  green: look(0.27, 0.38, 0.19),
  hazel: {
    stroma: linear(0.26, 0.24, 0.16),
    collarette: linear(0.42, 0.25, 0.1),
  },
  lightBrown: look(0.5, 0.29, 0.095),
  brown: look(0.29, 0.15, 0.065),
  darkBrown: {
    stroma: linear(0.2, 0.11, 0.055),
    collarette: linear(0.32, 0.17, 0.08),
  },
};

function look(r: number, g: number, b: number): IHumanIrisPalette {
  return { stroma: linear(r, g, b), collarette: linear(0.5, 0.29, 0.095) };
}

/** IEC 61966-2-1 decoding of one sRGB colour. */
function linear(
  r: number,
  g: number,
  b: number,
): readonly [number, number, number] {
  return [decodeHumanSrgb(r), decodeHumanSrgb(g), decodeHumanSrgb(b)];
}

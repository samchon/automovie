import type { AutoMovieHumanIrisColor } from "@automovie/interface";

import { decodeHumanSrgb } from "./decodeHumanSrgb";

interface IIrisPalette {
  readonly stroma: readonly [number, number, number];
  readonly collarette: readonly [number, number, number];
}

/**
 * Iris albedo by category: defaults for a person who names a colour, decoded
 * from optical sRGB presets.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): Blue, Brown, Green,
 *   Hazel and Gray presets and the inner collarette ring
 */
export const HUMAN_IRIS_PALETTE: Readonly<Record<AutoMovieHumanIrisColor, IIrisPalette>> = {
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

function look(r: number, g: number, b: number): IIrisPalette {
  return { stroma: linear(r, g, b), collarette: linear(0.5, 0.29, 0.095) };
}

function linear(
  r: number,
  g: number,
  b: number,
): readonly [number, number, number] {
  return [decodeHumanSrgb(r), decodeHumanSrgb(g), decodeHumanSrgb(b)];
}

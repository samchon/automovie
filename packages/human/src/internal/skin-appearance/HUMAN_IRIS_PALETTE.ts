import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieHumanIrisColor } from "@automovie/interface";

import type { IHumanIrisPalette } from "./IHumanIrisPalette";

/**
 * Iris albedo by category, decoded from the sRGB presets of an artist and not
 * measured.
 *
 * The source has no light or dark brown look, so those two mappings are unverified.
 * Light brown takes the brown of the inner ring that all looks share. Dark brown,
 * the category that reads nearly black, takes black for both parts, since a brown
 * ring would lift it out of that category.
 *
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   OverlayPainter/Plugins/EyeIrisGeneratorPlugin.cs: the looks Blue, Brown, Green,
 *   Hazel and Gray and the inner ring; https://github.com/umasteeringgroup/UMA
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT), SRP/Colors/EyesColors.asset:
 *   its entry Black; https://github.com/umasteeringgroup/UMA
 */
export const HUMAN_IRIS_PALETTE: Readonly<Record<AutoMovieHumanIrisColor, IHumanIrisPalette>> = {
  blue: look(0.19, 0.39, 0.53),
  gray: look(0.38, 0.4, 0.41),
  green: look(0.27, 0.38, 0.19),
  hazel: look(0.4, 0.32, 0.13),
  lightBrown: look(0.5, 0.29, 0.095),
  brown: look(0.29, 0.15, 0.065),
  darkBrown: {
    stroma: linear(0.09433961, 0.09433961, 0.09433961),
    collarette: linear(0.09433961, 0.09433961, 0.09433961),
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
  function decode(value: number): number {
    return value <= 0.04045
      ? value / 12.92
      : AutoMovieGeometryMath.pow((value + 0.055) / 1.055, 2.4);
  }
  return [decode(r), decode(g), decode(b)];
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
} from "@automovie/interface";

import { humanHairTint } from "./humanHairTint";

/**
 * Linear colour of brow hairs of one dye, before a hair's own shade.
 *
 * Dark dyes are lifted and light ones held back by their luminance, since the
 * hairs lie apart on the skin.
 *
 * @reference Humanoit src/portrait/eyes.js at ab8ca9cf (MIT), `browMat.color`:
 *   the law and its numbers.
 */
export function humanBrowTint(color: AutoMovieHumanHairColor): IAutoMovieColor {
  const { r, g, b }: IAutoMovieColor = humanHairTint(color);
  const gain: number = 1.82 / (1 + 3.37 * (0.21 * r + 0.72 * g + 0.07 * b));
  function lift(value: number): number {
    return AutoMovieGeometryMath.clamp(gain * value, 0.008, 1);
  }
  return { r: lift(r), g: lift(g), b: lift(b), a: 1, hex: null };
}

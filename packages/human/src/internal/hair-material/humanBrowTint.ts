import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieColor } from "@automovie/interface";

/**
 * Linear colour that brow hairs of one colour take, before a hair's own shade.
 *
 * Dark hair is lifted and light hair held back by its luminance, since the
 * hairs lie apart on the skin.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the law of its brows and
 *   its numbers
 */
export function humanBrowTint({ r, g, b }: IAutoMovieColor): IAutoMovieColor {
  const gain: number = 1.82 / (1 + 3.37 * (0.21 * r + 0.72 * g + 0.07 * b));
  function lift(value: number): number {
    return AutoMovieGeometryMath.clamp(gain * value, 0.008, 1);
  }
  return { r: lift(r), g: lift(g), b: lift(b), a: 1, hex: null };
}

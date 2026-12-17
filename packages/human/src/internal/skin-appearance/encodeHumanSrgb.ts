import { AutoMovieCoreMath } from "@automovie/core";

/** IEC 61966-2-1 transfer of a linear value in `[0, 1]` to one byte. */
export function encodeHumanSrgb(linear: number): number {
  return Math.round(
    255 * (linear <= 0.0031308
      ? 12.92 * linear
      : 1.055 * AutoMovieCoreMath.pow(linear, 1 / 2.4) - 0.055),
  );
}

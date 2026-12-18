import { AutoMovieCoreMath } from "@automovie/core";

/** Encode one linear channel by the sRGB transfer function of IEC 61966-2-1. */
export function encodeLinearChannel(value: number): number {
  return value <= 0.0031308
    ? 12.92 * value
    : 1.055 * AutoMovieCoreMath.pow(value, 1 / 2.4) - 0.055;
}

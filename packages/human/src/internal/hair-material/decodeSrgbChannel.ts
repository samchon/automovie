import { AutoMovieCoreMath } from "@automovie/core";

/** Decode one sRGB channel by the transfer function of IEC 61966-2-1. */
export function decodeSrgbChannel(value: number): number {
  return value <= 0.04045
    ? value / 12.92
    : AutoMovieCoreMath.pow((value + 0.055) / 1.055, 2.4);
}

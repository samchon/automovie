import { AutoMovieGeometryMath } from "@automovie/geometry";

/** IEC 61966-2-1 decoding of one sRGB channel, from zero to one, to linear light. */
export function decodeHumanSrgb(value: number): number {
  return value <= 0.04045
    ? value / 12.92
    : AutoMovieGeometryMath.pow((value + 0.055) / 1.055, 2.4);
}

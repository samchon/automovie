import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

/**
 * The range of the part of a vector along the direction of another one, from the range of their
 * dot product and that of the length of the other one.
 *
 * The part is never longer than the vector, which bounds it alone where the other one may have
 * no direction.
 *
 * @param whole Greatest length of the vector.
 */
export function shareAlong(
  [low, high]: IInterval,
  [short, long]: IInterval,
  whole: number,
): IInterval {
  if (!(short > 0)) return [-whole, whole];
  return [
    Math.max(-whole, low / (low < 0 ? short : long)),
    Math.min(whole, high / (high < 0 ? long : short)),
  ];
}

type IInterval = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

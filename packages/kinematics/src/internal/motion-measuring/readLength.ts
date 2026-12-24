import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";

/**
 * Read the distance of both origins, or its first or second rate.
 *
 * @param bend The second rates, for the second rate alone.
 * @returns `null` for a rate at distance 0, where there is none.
 */
export function readLength(
  { place, placeRate }: ITrackEnd,
  bend: ITrackBend | null,
  order: 0 | 1 | 2,
): number | null {
  const dot = (a: Float64Array, b: Float64Array): number => a[0]! * b[0]! +
    a[1]! * b[1]! +
    a[2]! * b[2]!;
  const length: number = Math.sqrt(dot(place, place));
  if (order === 0) return length;
  if (length === 0) return null;
  const rate: number = dot(place, placeRate) / length;
  if (order === 1) return rate;
  // d'' = (|r'|^2 + r . r'' - d'^2) / d
  return (dot(placeRate, placeRate) + dot(place, bend!.place) - rate * rate) /
    length;
}

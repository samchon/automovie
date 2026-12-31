import type { IFrameRates } from "./IFrameRates";

/**
 * Bound how fast a point moves in the axes of a link over a part.
 *
 * @param speed Greatest speed of the point in the world.
 * @param link Bounds of the link.
 * @param away Metres between both at the begin of the part.
 * @param seconds Length of the part.
 */
export function pointSpeed(
  speed: number,
  { place, turn }: IFrameRates,
  away: number,
  seconds: number,
): number {
  const apart: number = speed + place[1]!;
  return apart + turn[1]! * (away + seconds * apart);
}

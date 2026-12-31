import type { IFrameRates } from "./IFrameRates";
import { multiplyVariation } from "./multiplyVariation";

/**
 * Bound the rates of one frame as another one sees it, both bounded in the same axes.
 *
 * @param distance Metres between both at the begin of the part.
 * @param seconds Length of the part.
 */
export function seenRates(
  around: IFrameRates,
  there: IFrameRates,
  distance: number,
  seconds: number,
): IFrameRates {
  const away: Float64Array = there.place.map(
    (value: number, order: number): number => value + around.place[order]!,
  );
  // The two places can lie far from the origin and near each other.
  away[0] = distance + seconds * away[1]!;
  return {
    place: multiplyVariation(around.turn, away),
    turn: multiplyVariation(around.turn, there.turn),
  };
}

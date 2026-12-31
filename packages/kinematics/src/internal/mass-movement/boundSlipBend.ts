import type { IFrameRates } from "../least-work/IFrameRates";
import { multiplyVariation } from "../least-work/multiplyVariation";

/**
 * Bound the third rate of the slip between two frames at a point fixed in the first.
 *
 * Let `p` be that point in the axes of the second frame, and `W` the turn from there to the
 * axes of the first. The slip in the axes of the first frame is `-W p'`. Its part along a plane
 * fixed there is no greater, and the turn of the first frame brings it into the axes of the world.
 * The product rule with every sign made positive bounds the rates of each product.
 *
 * For two frames that only shift by cubics the slip is a quadratic, and the bound is 0.
 *
 * @param arm Distance of the point from the origin of the first frame, metres.
 * @param reach Greatest distance of the point from the origin of the second frame, metres.
 * @returns Metres per second to the fourth.
 */
export function boundSlipBend(
  first: IFrameRates,
  second: IFrameRates,
  arm: number,
  reach: number,
): number {
  const away: Float64Array = first.place.map((value, order) =>
    order === 0
      ? reach
      : value + arm * first.turn[order]! + second.place[order]!);
  const point: Float64Array = multiplyVariation(second.turn, away);
  // The slip has one rate less than the point, and its fourth is not asked.
  const passing: Float64Array = Float64Array.of(point[1]!, point[2]!, point[3]!, point[4]!, 0);
  const turn: Float64Array = multiplyVariation(first.turn, second.turn);
  return multiplyVariation(first.turn, multiplyVariation(turn, passing))[3]!;
}

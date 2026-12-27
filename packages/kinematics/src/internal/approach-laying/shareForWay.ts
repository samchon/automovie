import type { IUnitStep } from "./IUnitStep";
import { shareForRate } from "./shareForRate";

/**
 * {@link shareForRate} of several numbers that move together: what counts is the part of
 * the rate along the way. Without a way the rate stands against it.
 *
 * @param rate Wanted rates times the seconds of the movement.
 * @param least The least share that it may take, or absent the one of the step.
 */
export function shareForWay(
  step: IUnitStep,
  way: Float64Array,
  rate: Float64Array,
  least?: number,
): number {
  let along: number = 0;
  let length: number = 0;
  for (let c: number = 0; c < way.length; ++c) {
    along += way[c]! * rate[c]!;
    length += way[c]! * way[c]!;
  }
  return shareForRate(step, length === 0 ? -1 : along / length, least);
}

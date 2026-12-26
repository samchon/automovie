import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveState } from "../motion-measuring/curveState";

/**
 * Find the second up to which a rate that a coordinate gained at once fades, so that its limit of acceleration holds.
 *
 * The gain runs out as one cubic. Over `T` seconds that takes an acceleration of `-4 / T` of the gain at its begin,
 * which rises in a line to `2 / T` of it at its end. The movement below adds its own. Where that alone passes the
 * limit, its own peak is what the sum may reach.
 *
 * @param curve The movement below the gain, or `null` where it stands.
 * @param gain Units per second that are gained.
 * @param limit Greatest acceleration, units per square second.
 * @param least The second at which it ends when the limit leaves room for that.
 * @param most The last second at which it may end.
 */
export function fadeSecond(
  curve: IAutoMovieStagedCurve | null,
  second: number,
  gain: number,
  limit: number,
  least: number,
  most: number,
): number {
  const below = (at: number, side: "left" | "right"): number => (curve === null ? 0 : curveState(curve, at, side)[2][0]!);
  const room: number = limit + Math.sign(gain) * below(second, "right");
  let span: number = Math.max(least - second, room > 0 ? (4 * Math.abs(gain)) / room : 0);
  while (second + span < most && !holds(second + span)) span *= GROWTH;
  return Math.min(most, second + span);

  /** Both accelerations are straight between two knots of the movement, so their sum is greatest at one of these. */
  function holds(end: number): boolean {
    const knots: readonly number[] = curve === null ? [] : Array.from(curve.times).filter((time) => second < time && time < end);
    let own: number = limit;
    let whole: number = 0;
    for (const [at, side] of [[second, "right"], ...knots.flatMap((time) => [[time, "left"], [time, "right"]] as const), [end, "left"]] as const) {
      const base: number = below(at, side);
      const share: number = (at - second) / (end - second);
      own = Math.max(own, Math.abs(base));
      whole = Math.max(whole, Math.abs(base + (gain * (6 * share - 4)) / (end - second)));
    }
    return whole <= own * ROUNDING;
  }
}

/** Factor by which a fade that is still too sharp behind its begin is made longer. */
const GROWTH: number = 1.25;

/** Two sums of the same numbers in another order are one. */
const ROUNDING: number = 1 + 16 * Number.EPSILON;

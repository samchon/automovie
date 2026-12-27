import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { shareOf } from "../rig-room/shareOf";
import { sumOf } from "../rig-room/sumOf";
import type { INumberedRig } from "./INumberedRig";

/**
 * Bring every range that several coordinates share back into its bounds, in place.
 *
 * All that push a sum past its bound give up the same share of their way from rest. What the
 * coordinates of one link push counts as one, so a turn that is written on two axes gives as much
 * as on one. A coordinate that stands in the sum by a table or times another one alone gives nothing.
 *
 * @returns The coordinates that gave.
 */
export function giveSumsBack(
  { couplings, coordinates: all }: INumberedRig,
  values: Float64Array,
): ReadonlySet<number> {
  const gave: Set<number> = new Set();
  // A coordinate can stand in two sums. Each pass only ever goes toward rest.
  for (let pass: number = 0; pass < couplings.length; ++pass) {
    let changed: boolean = false;
    for (const sum of couplings) {
      if (sum.type !== "sum" || sum.least === sum.most) continue;
      const { value } = sumOf(sum, values);
      const excess: number = value > sum.most
        ? value - sum.most
        : value < sum.least
          ? value - sum.least
          : 0;
      if (excess === 0) continue;
      const pushes: readonly IPush[] = listPushes(sum, Math.sign(excess));
      const pushed: number = pushes.reduce(
        (before, { whole }) => before + whole,
        0,
      );
      if (pushed === 0) continue;
      const share: number = Math.min(1, excess / pushed);
      for (const { whole, past, slots } of pushes)
        for (const slot of slots) {
          const coordinate: number = sum.coordinates[slot]!;
          const { rest } = all[coordinate]!;
          const next: number = rest +
            (values[coordinate]! -
            rest) * (1 -
            (share *
            whole) / past);
          if (next === values[coordinate]) continue;
          values[coordinate] = next;
          gave.add(coordinate);
          changed = true;
        }
    }
    if (!changed) break;
  }
  return gave;

  function listPushes(
    sum: IAutoMovieResolvedRig.ISum,
    sign: number,
  ): readonly IPush[] {
    const pushes: Map<number, IPush> = new Map();
    sum.coordinates.forEach((coordinate, slot): void => {
      if (sum.tables?.[slot] || (sum.times?.[slot] ?? -1) >= 0) return;
      const { link, rest } = all[coordinate]!;
      // What other terms take back from the coordinate, it does not push.
      const factor: number = sum.factors[slot]!;
      const { share } = shareOf(sum, coordinate, values) ?? { share: factor };
      const way: number = share * (values[coordinate]! - rest);
      const key: number = link < 0 ? -1 - coordinate : link;
      const push: IPush = pushes.get(key) ?? { whole: 0, past: 0, slots: [] };
      pushes.set(key, push);
      push.whole += way;
      if (way * sign <= 0) return;
      push.past += way;
      push.slots.push(slot);
    });
    return [...pushes.values()].filter(({ whole }) => whole * sign > 0);
  }
}

/** One way along which the coordinates of a link, or one channel, push a sum past its bound. */
interface IPush {
  /** What all of its terms add to the sum from rest on. */
  whole: number;

  /** What those of them add that push it past the bound. */
  past: number;

  /** Those terms, as slots of the sum. */
  readonly slots: number[];
}

import type { ICurveWish } from "./ICurveWish";
import type { IMomentPlan } from "./IMomentPlan";
import { curveReader } from "./curveReader";

/**
 * Read each curve at the second at which its duration begins.
 *
 * A duration that never begins and a curve of which no key comes have no entry.
 *
 * @param seconds Second of each moment, not a number for one that does not come.
 */
export function readCurveWishes(
  curves: readonly ICurveWish[],
  plan: IMomentPlan,
  seconds: Float64Array,
): ReadonlyMap<number, number> {
  const read: ReturnType<typeof curveReader> = curveReader(plan, seconds);
  return new Map(
    curves.flatMap(
      (wish: ICurveWish): readonly (readonly [number, number])[] => {
        const value: number | null = Number.isNaN(seconds[wish.from])
          ? null
          : read(wish, seconds[wish.from]);
        return value === null ? [] : [[wish.index, value]];
      },
    ),
  );
}

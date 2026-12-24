import type {
  IAutoMovieMotionCycle as Cycle,
  IAutoMovieMotionTravelStride,
} from "@automovie/interface";

import type { IPeriodicCycle } from "./IPeriodicCycle";
import { preparePeriodicCycle } from "./preparePeriodicCycle";

// AutoMovie 3c0be7ab40 motion-compiler/movement/travel/prepareStrideTravel.ts,
// Wilson (1966) metachronal footfalls. Keep the declared front-to-back order.
export function preparePairCycle(
  travel: IAutoMovieMotionTravelStride,
): IPeriodicCycle | null {
  const { pairs, lag, duty, opposition = 0.5, start, end = Infinity, frequency, offset } = travel;
  if (!(pairs.length && duty > 0 && duty < 1 && lag >= 0 && lag < 1 &&
      opposition >= 0 && opposition < 1)) return null;
  const feet: Cycle.IFootfall[] = [];
  const ids: Set<string> = new Set();
  for (const [index, pair] of pairs.entries()) {
    if (!pair.left && !pair.right) return null;
    for (const side of ["left", "right"] as const) {
      const effector: string | undefined = pair[side];
      if (effector === undefined) continue;
      if (!effector || ids.has(effector)) return null;
      ids.add(effector);
      const phase: number = (pairs.length -
        1 -
        index) * lag +
        (side === "right" ? opposition : 0);
      feet.push({ effector, duty, touchdown: phase % 1 });
    }
  }
  return preparePeriodicCycle("stride", start, end, frequency, offset, feet);
}

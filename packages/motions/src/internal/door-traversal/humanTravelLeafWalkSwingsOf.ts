import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { IHumanTravelLeafWalkSwing as IHumanTravelLeafWalkSwing } from "./IHumanTravelLeafWalkSwing";
import { HUMAN_TRAVEL_LEAF_WALK_PLAN_GAP_SECONDS as GAP_SECONDS } from "./HUMAN_TRAVEL_LEAF_WALK_PLAN_GAP_SECONDS";

/**
 * Both feet's swings in order: each foot's gaps between its contact
 * windows, overlapping swings joined.
 */
export function humanTravelLeafWalkSwingsOf(plan: IAutoMovieMotionHumanActionPlan): IHumanTravelLeafWalkSwing[] {
  const all: IHumanTravelLeafWalkSwing[] = [];
  // Each foot's contact windows, in the plan's order.
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (const window of plan.contacts) {
    const held: [number, number] = [
      window.start * plan.end,
      window.end * plan.end,
    ];
    if (window.part === "leftFoot") left.push(held);
    else if (window.part === "rightFoot") right.push(held);
  }
  for (const held of [left, right]) {
    held.sort(
      (a: [number, number], b: [number, number]): number => a[0] - b[0],
    );
    let end: number = 0;
    for (const [from, to] of held) {
      if (from > end + GAP_SECONDS) all.push({ off: end, on: from });
      end = Math.max(end, to);
    }
    if (held.length > 0 && end < plan.end - GAP_SECONDS)
      all.push({ off: end, on: plan.end });
  }
  all.sort((a: IHumanTravelLeafWalkSwing, b: IHumanTravelLeafWalkSwing): number => a.off - b.off);
  const joined: IHumanTravelLeafWalkSwing[] = [];
  for (const swing of all) {
    const last: IHumanTravelLeafWalkSwing | undefined = joined.at(-1);
    if (last !== undefined && swing.off < last.on)
      last.on = Math.max(last.on, swing.on);
    else joined.push({ ...swing });
  }
  return joined;
}

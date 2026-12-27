import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { cutSeconds } from "../least-work/cutSeconds";
import { leadCuts } from "./leadCuts";

/**
 * Split a meeting at changes of who leads whom. A lead can gain or lose a
 * direction at a knot even if the same relation holds across it. Use a point
 * inside each piece for membership, and the right side for an instant.
 */
export function carryingTimes(
  motion: IAutoMovieStagedMotion,
  interval: IAutoMovieMotionInterval,
): readonly (IAutoMovieMotionInterval & { readonly second: number })[] {
  const edges: number[] = [];
  const leads = new Set<number>();
  for (const { interval: { start, end }, lead } of motion.relations) {
    if (end <= interval.start || start >= interval.end) continue;
    edges.push(start, end);
    if (lead >= 0) leads.add(lead);
  }
  for (const lead of leads)
    for (const second of leadCuts(motion.curves[lead]!, interval))
      edges.push(second);
  const times = cutSeconds([], interval, edges);
  return times.slice(1).map((end, i) => {
    const start = times[i]!;
    const middle = start + (end - start) / 2;
    return { start, end, second: middle < end ? middle : start };
  });
}

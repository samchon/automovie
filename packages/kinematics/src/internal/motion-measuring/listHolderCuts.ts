import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import { leadCuts } from "./leadCuts";

/**
 * The seconds inside a span at which another body or contact may come to bear something.
 *
 * They are the borders of the phases, the begins and ends of all relations and the turns and knots of their leads.
 * What bears some bodies stays the same between two of them.
 */
export function listHolderCuts(
  { motion, schedule }: IMeasureContext,
  { start, end }: IAutoMovieMotionInterval,
): readonly number[] {
  const cuts: number[] = schedule.phases.flatMap(({ interval }) => [interval.start, interval.end]);
  for (const { interval: during, lead } of motion.relations) {
    if (during.start >= end || during.end <= start) continue;
    cuts.push(during.start, during.end);
    if (lead >= 0) cuts.push(...leadCuts(motion.curves[lead]!, { start, end }));
  }
  return cuts.filter((second) => start < second && second < end);
}

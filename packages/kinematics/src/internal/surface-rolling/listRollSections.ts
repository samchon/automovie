import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IRollingLead } from "./IRollingLead";

/**
 * Divide the time from the first touch on where a relation begins or ends and where a
 * statement takes something over, in order of time.
 *
 * @param end Second at which the movement ends.
 * @param others Further seconds at which a stretch ends.
 */
export function listRollSections(
  leads: readonly { readonly lead: IRollingLead; readonly interval: IAutoMovieMotionInterval }[],
  end: number,
  others: readonly number[],
): readonly IRollStretch[] {
  const borders = new Set<number>([end]);
  let begin = Infinity;
  for (const { interval } of leads) {
    begin = Math.min(begin, interval.start);
    borders.add(interval.start);
    borders.add(interval.end);
  }
  for (const second of others) borders.add(second);
  const times = [...borders]
    .filter((second) => second >= begin && second <= end)
    .sort((a, b) => a - b);
  const byStart = new Map(times.map((second, index) => [second, index]));
  const sections = times.slice(1).map((to, index) => ({
    interval: { start: times[index]!, end: to },
    leads: [] as IRollingLead[],
  }));
  // Visit the relations in their stated order, even when a later one begins first.
  for (const { lead, interval } of leads) {
    const start = byStart.get(interval.start);
    if (start === undefined) continue;
    const last = byStart.get(Math.min(interval.end, end))!;
    for (let index = start; index < last; ++index)
      sections[index]!.leads.push(lead);
  }
  return sections;
}

/** A time in which the same relations roll a body. */
interface IRollStretch {
  readonly interval: IAutoMovieMotionInterval;
  readonly leads: readonly IRollingLead[];
}

import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IKeptGap } from "./IKeptGap";

/**
 * Find each body's connected intervals in one sweep. The last request to
 * enter a group decides when its way is tried, as in incremental merging.
 * A point at a border joins both sides. Two spans just touching do not.
 */
export function groupGaps<Gap extends IKeptGap>(
  gaps: readonly Gap[],
): readonly IGapGroup<Gap>[] {
  const entries: { body: number; gap: Gap; order: number }[] = [];
  for (const gap of gaps)
    for (
      const body of
      gap.yields === -1 ? new Set([gap.a.body, gap.b.body]) : [gap.yields]
    )
      entries.push({ body, gap, order: entries.length });
  entries.sort((a, b) => a.body - b.body || a.gap.interval.start - b.gap.interval.start ||
    a.gap.interval.end - b.gap.interval.end);
  const groups: IGapGroup<Gap>[] = [];
  let last: IGapGroup<Gap> | undefined;
  for (const { body, gap, order } of entries) {
    const { start, end } = gap.interval;
    if (!last || last.body !== body || start > last.interval.end ||
      (start === last.interval.end && start < end && !last.point)) {
      last =
        { body, interval: gap.interval, gaps: [gap], order, point: start === end };
      groups.push(last);
    } else {
      if (end > last.interval.end) {
        last.interval = { start: last.interval.start, end };
        last.point = false;
      }
      if (start === end && end === last.interval.end) last.point = true;
      last.order = Math.max(order, last.order);
      last.gaps.push(gap);
    }
  }
  return groups.sort((a, b) => a.order - b.order);
}

/** Pairs that one body gets past by one way. */
interface IGapGroup<Gap> {
  readonly body: number;
  interval: IAutoMovieMotionInterval;
  readonly gaps: Gap[];
  order: number;
  point: boolean;
}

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
  const begin: number = Math.min(
    ...leads.map(({ interval }): number => interval.start),
  );
  const borders: readonly number[] = [...new Set([...leads.flatMap((
    { interval },
  ): number[] => [interval.start, interval.end]), ...others, end])]
    .filter((second: number): boolean => second >= begin && second <= end)
    .sort((a: number, b: number): number => a - b);
  return borders.slice(1).map((to: number, index: number): IRollStretch => {
    const from: number = borders[index]!;
    return {
      interval: { start: from, end: to },
      leads: leads.filter(({ interval }): boolean => interval.start <= from && to <= interval.end).map(
        ({ lead }) => lead,
      ),
    };
  });
}

/** A time in which the same relations roll a body. */
interface IRollStretch {
  readonly interval: IAutoMovieMotionInterval;
  readonly leads: readonly IRollingLead[];
}

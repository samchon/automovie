import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFindings } from "./IFindings";

/**
 * End the answer to a requirement at a second.
 *
 * What holds or stays untested over a time does so over each part of it, so it is cut. The numbers of a
 * miss belong to its whole time, and the search for its ends depends on the time that is asked.
 *
 * @returns The answer up to there, or `null` when it reaches further and has a miss, which has to be
 *   read anew.
 */
export function cutAnswer(answer: IFindings, end: number): IFindings | null {
  const { violations, holds, untested } = answer;
  if ([...violations, ...holds, ...untested].every(({ interval }): boolean => interval.end <= end))
    return answer;
  if (violations.length > 0) return null;
  const cut = <Entry extends { readonly interval: IAutoMovieMotionInterval }>(
    entries: readonly Entry[],
  ): readonly Entry[] => entries.flatMap((one: Entry): readonly Entry[] => {
    const { start, end: until } = one.interval;
    if (until <= end) return [one];
    return start < end ? [{ ...one, interval: { start, end } }] : [];
  });
  return { violations, holds: cut(holds), untested: cut(untested) };
}

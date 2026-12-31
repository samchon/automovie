import type { IAutoMovieResolvedSpan } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";

/**
 * The seconds of a span that need a pose only where the way through the others misses them.
 *
 * Such a second was the worst one of a smaller span or of an earlier check, and nothing states it. The worst one of
 * the span itself, the ends of its interval and every named second are solved in any case, so no named time is lost.
 *
 * @param span The span that is solved.
 * @param former Former worst seconds of the work.
 * @param named Seconds that a statement, a target, a lock or a mass names.
 */
export function listSparedSeconds(
  { interval, worst, seconds }: Pick<IAutoMovieResolvedSpan, "interval" | "worst" | "seconds">,
  former: readonly number[],
  named: readonly number[],
): ReadonlySet<number> {
  const spared = new Set<number>();
  if (former.length === 0) return spared;
  for (const second of seconds)
    if (
      second > interval.start && second < interval.end && !isOneSecond(second, worst) &&
      former.some((one) => isOneSecond(one, second)) && !named.some((one) => isOneSecond(one, second))
    ) spared.add(second);
  return spared;
}

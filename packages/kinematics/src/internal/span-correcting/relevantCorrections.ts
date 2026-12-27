import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { ISpanReach } from "./ISpanReach";

/**
 * Filter `corrections` to those that can affect the solve of a span: they move a body that it can read, and
 * they begin before the last second that it reads.
 *
 * @param between The seconds that are solved between those of the span.
 * @param reachOf What the solve can read. It is asked only where there is a correction.
 */
export function relevantCorrections(
  corrections: readonly IAutoMovieResolvedPieces[],
  between: readonly number[],
  reachOf: () => ISpanReach,
): readonly IAutoMovieResolvedPieces[] {
  if (corrections.length === 0) return corrections;
  const { bodies, end } = reachOf();
  const until: number = Math.max(end, ...between);
  return corrections.filter(
    (one) => bodies.has(one.body) && one.interval.start <= until,
  );
}

import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { IMomentPlan } from "./IMomentPlan";
import { shareSecond } from "./shareSecond";
import { shareWeights } from "./shareWeights";

/**
 * Moments that stated seconds alone put before the begin of the staging: those stated there,
 * and those at a share between such ones.
 *
 * Nothing that is found can bring them after the begin, so the floor asks nothing of them. A
 * later plan has none, because its floor lies behind all that was stated before it.
 */
export function earlyMoments(
  moments: readonly IAutoMovieResolvedMoment[],
  { seconds, now }: IMomentPlan,
  never: readonly boolean[],
): ReadonlySet<number> {
  if (now !== null) return new Set();
  const secondOf = (moment: number): number | null => {
    const known: number | null = seconds[moment];
    if (known !== null || moments[moment].between === null) return known;
    const weights: ReadonlyMap<number, number> = shareWeights(
      moments,
      seconds,
      moment,
    );
    return [...weights.keys()].every(
      (around: number): boolean => seconds[around] !== null,
    )
      ? shareSecond(
          weights,
          seconds.map((second: number | null): number => second ?? 0),
        )
      : null;
  };
  return new Set(
    [...moments.keys()].filter(
      (moment: number): boolean => !never[moment] && (secondOf(moment) ?? 0) < 0,
    ),
  );
}

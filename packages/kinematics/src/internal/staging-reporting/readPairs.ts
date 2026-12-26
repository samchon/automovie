import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { samplePlaced } from "../clearance-measuring/samplePlaced";
import { spansBelow } from "../clearance-measuring/spansBelow";
import type { IAskedPair } from "./IAskedPair";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { IReadPair } from "./IReadPair";
import { listedGap } from "./listedGap";

/**
 * Read what each pair keeps over a time, and tell those that break it, that nobody could test
 * and that `listedGap` wants told.
 *
 * @param near Whether pairs are told that only came near.
 */
export function readPairs(
  placed: IPlacedUnits,
  asked: readonly IAskedPair[],
  interval: IAutoMovieMotionInterval,
  near: boolean,
  time: number = 0,
): readonly IReadPair[] {
  const { missing: lacks } = placed;
  const untested = (pair: IAskedPair, missing: string): IReadPair => ({
    pair,
    interval,
    least: null,
    worst: null,
    outcome: { type: "untested", missing },
  });
  const lost: readonly IReadPair[] = asked.flatMap((pair) => {
    const missing: string | null = lacks[pair.a] ?? lacks[pair.b] ?? null;
    return missing === null ? [] : [untested(pair, missing)];
  });
  const known: readonly IAskedPair[] = asked.filter(
    ({ a, b }) => (lacks[a] ?? lacks[b] ?? null) === null,
  );
  const sampled = samplePlaced(
    placed,
    known,
    ({ law }) => listedGap(law, near),
    interval,
    time,
  );
  return [
    ...lost,
    ...sampled.flatMap((one): readonly IReadPair[] => {
      const { missing, pair } = one;
      if (missing !== null) return [untested(pair, missing)];
      const { gap, slack } = pair.law;
      const broken = spansBelow(one, gap - slack);
      if (broken.length > 0)
        return broken.map((span) => ({
          ...span,
          pair,
          outcome: {
            type: "nearest",
            remains: { value: gap - span.least, unit: "m" },
            against: [],
          },
        }));
      return spansBelow(one, listedGap(pair.law, near) - slack).map((span) => ({
        ...span,
        pair,
        outcome: {
          type: "met",
          remains: { value: 0, unit: "m" },
          by: "samples",
        },
      }));
    }),
  ];
}

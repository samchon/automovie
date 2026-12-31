import type { IAutoMovieMotionInterval, IAutoMovieWorkObserver } from "@automovie/interface";

import type { IProvenPair } from "../clearance-measuring/IProvenPair";
import { provePlaced } from "../clearance-measuring/provePlaced";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedPair } from "./IAskedPair";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { IReadPair } from "./IReadPair";
import { listedGap } from "./listedGap";

/**
 * Prove what each pair keeps over a time, and tell those that break it, that nobody could test
 * and that `listedGap` wants told.
 *
 * @param near Whether pairs are told that only came near.
 * @param time Seconds within which the begin and the end of what is told are found.
 * @param work Charged before each placement of the units.
 */
export function readPairs(
  placed: IPlacedUnits,
  asked: readonly IAskedPair[],
  interval: IAutoMovieMotionInterval,
  near: boolean,
  time: number,
  findings?: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): readonly IReadPair[] {
  const { missing: lacks } = placed;
  const untested = (
    pair: IAskedPair,
    during: IAutoMovieMotionInterval,
    missing: string,
  ): IReadPair => ({
    pair,
    interval: during,
    least: null,
    worst: null,
    outcome: { type: "untested", missing },
  });
  const lost: readonly IReadPair[] = asked.flatMap((pair) => {
    const missing: string | null = lacks[pair.a] ?? lacks[pair.b] ?? null;
    return missing === null ? [] : [untested(pair, interval, missing)];
  });
  const known: readonly IAskedPair[] = asked.filter(
    ({ a, b }) => (lacks[a] ?? lacks[b] ?? null) === null,
  );
  // A pair that keeps its gap may still be told from a wider one on. Both are proven in one walk.
  const isWider = ({ law }: IAskedPair): boolean => listedGap(law, near) >
    law.gap;
  const wider: readonly IAskedPair[] = known.filter(isWider);
  const proven: readonly IProvenPair[] = provePlaced(
    placed,
    [
      ...known,
      ...wider.map((pair) => ({ ...pair, law: { ...pair.law, gap: listedGap(pair.law, near) } })),
    ],
    interval,
    time,
    findings,
    work,
  );
  const listedOf: ReadonlyMap<IAskedPair, IProvenPair> = new Map(
    wider.map((pair, index) => [pair, proven[known.length + index]!]),
  );
  return [
    ...lost,
    ...known.flatMap((pair, number): readonly IReadPair[] => {
      const { breaches, open } = proven[number]!;
      const listed: IProvenPair | undefined = listedOf.get(pair);
      const read: readonly IReadPair[] = [
        ...breaches.map(({ interval: during, least, worst }): IReadPair => ({
          interval: during,
          least,
          worst,
          pair,
          outcome: {
            type: "nearest",
            remains: { value: pair.law.gap - least, unit: "m" },
            against: [],
          },
        })),
        ...open.map((one) => untested(pair, one.interval, one.missing)),
      ];
      if (read.length > 0 || listed === undefined) return read;
      return listed.breaches.map(({ interval: during, least, worst }) => ({
        interval: during,
        least,
        worst,
        pair,
        outcome: {
          type: "met",
          remains: { value: 0, unit: "m" },
          by: "proof",
        },
      }));
    }),
  ];
}

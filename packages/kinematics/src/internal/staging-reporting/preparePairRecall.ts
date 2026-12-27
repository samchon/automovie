import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "./IPairLaw";
import type { IPairReading } from "./IPairReading";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Index the last check by both links and their law, retaining the order of its readings.
 * A clear answer must cover the time in question. Without it or a reported miss during
 * that time, the reporter has to read the pair.
 */
export function preparePairRecall(
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
): (
  law: IPairLaw,
  one: ISolidUnit,
  other: ISolidUnit,
  interval: IAutoMovieMotionInterval,
) => readonly IPairReading[] | null {
  if (measured.length === 0) return () => null;
  const byPair: Map<string, AutoMovieKinematicsClearanceMeasuring.IMeasured[]> =
    new Map();
  for (let i: number = 0; i < measured.length; ++i) {
    const entry: AutoMovieKinematicsClearanceMeasuring.IMeasured = measured[i]!;
    const { a, b, statement, gap } = entry.clearance;
    const key: string = linkPairKey(a.body, a.link, b.body, b.link, statement, gap);
    let bucket = byPair.get(key);
    if (bucket === undefined) {
      bucket = [];
      byPair.set(key, bucket);
    }
    bucket.push(entry);
  }

  return (
    { gap, statement }: IPairLaw,
    one: ISolidUnit,
    other: ISolidUnit,
    { start, end }: IAutoMovieMotionInterval,
  ): readonly IPairReading[] | null => {
    // A link number alone cannot name a subset of its solids.
    if (one.split || other.split) return null;
    const own = byPair.get(
      linkPairKey(one.body, one.link, other.body, other.link, statement, gap),
    );
    if (own === undefined) return null;
    let clearUntil = start;
    const readings: IPairReading[] = [];
    for (let i: number = 0; i < own.length; ++i) {
      const { answer, interval, least, missing, worst } = own[i]!.clearance;
      const duringStart: number = Math.max(start, interval.start);
      const duringEnd: number = Math.min(end, interval.end);
      if (duringStart >= duringEnd) continue;
      const during: IAutoMovieMotionInterval = {
        start: duringStart,
        end: duringEnd,
      };
      if (answer === "clear") {
        if (duringStart <= clearUntil) clearUntil = Math.max(clearUntil, duringEnd);
      } else if (answer === "below" && least !== null) {
        readings.push({
          interval: during,
          least,
          worst:
            worst === null
              ? null
              : Math.min(Math.max(worst, duringStart), duringEnd),
          outcome: {
            type: "nearest",
            remains: { value: gap - least, unit: "m" },
            against: [],
          },
        });
      } else {
        readings.push({
          interval: during,
          least: null,
          worst: null,
          outcome: {
            type: "untested",
            missing: missing ?? "a reading of the distance",
          },
        });
      }
    }
    return readings.length > 0 || clearUntil >= end ? readings : null;
  };
}

function linkPairKey(
  bodyA: number,
  linkA: number,
  bodyB: number,
  linkB: number,
  statement: number,
  gap: number,
): string {
  return bodyA < bodyB || (bodyA === bodyB && linkA <= linkB)
    ? `${bodyA}:${linkA}:${bodyB}:${linkB}:${statement}:${gap}`
    : `${bodyB}:${linkB}:${bodyA}:${linkA}:${statement}:${gap}`;
}

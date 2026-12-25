import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "./IPairLaw";
import type { IPairReading } from "./IPairReading";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Index prior clearance measurements once by canonical `(body, link)` pair so recalling
 * measurements for eligible pairs runs in O(1) bucket lookup instead of scanning all
 * measurements per pair.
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
    const { a, b } = entry.clearance;
    const key: string = linkPairKey(a.body, a.link, b.body, b.link);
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
    const bucket = byPair.get(
      linkPairKey(one.body, one.link, other.body, other.link),
    );
    if (bucket === undefined) return null;
    const own: AutoMovieKinematicsClearanceMeasuring.IMeasured[] = [];
    for (let i: number = 0; i < bucket.length; ++i) {
      const entry = bucket[i]!;
      if (
        entry.clearance.gap === gap &&
        entry.clearance.statement === statement
      )
        own.push(entry);
    }
    if (own.length === 0) return null;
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
      if (answer === "below" && least !== null) {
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
      } else if (answer !== "clear") {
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
    return readings;
  };
}

function linkPairKey(
  bodyA: number,
  linkA: number,
  bodyB: number,
  linkB: number,
): string {
  return bodyA < bodyB || (bodyA === bodyB && linkA <= linkB)
    ? `${bodyA}:${linkA}:${bodyB}:${linkB}`
    : `${bodyB}:${linkB}:${bodyA}:${linkA}`;
}

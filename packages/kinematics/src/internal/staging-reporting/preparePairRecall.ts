import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "./IPairLaw";
import type { IPairReading } from "./IPairReading";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Index the last check by both links and their law, retaining the order of its readings.
 * Together the readings must cover the time in question. A minimum outside that time
 * says nothing about the minimum inside it, even when its bracket crosses the cut.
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
    const key: string = linkPairKey(
      a.body,
      a.link,
      b.body,
      b.link,
      statement,
      gap,
    );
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
    let covered = start;
    const readings: IPairReading[] = [];
    for (let i: number = 0; i < own.length; ++i) {
      const { answer, interval, least, missing, worst } = own[i]!.clearance;
      const duringStart: number = Math.max(start, interval.start);
      const duringEnd: number = Math.min(end, interval.end);
      if (duringStart >= duringEnd) continue;
      if (duringStart <= covered) covered = Math.max(covered, duringEnd);
      if (answer === "clear") continue;
      const during: IAutoMovieMotionInterval = {
        start: duringStart,
        end: duringEnd,
      };
      if (answer === "below" && least !== null) {
        if (worst === null
          ? duringStart !== interval.start || duringEnd !== interval.end
          : worst < duringStart || worst > duringEnd) return null;
        readings.push({
          interval: during,
          least,
          worst,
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
    return covered >= end ? readings : null;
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

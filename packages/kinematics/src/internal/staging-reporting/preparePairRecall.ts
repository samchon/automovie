import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IKnownPair } from "../clearance-measuring/IKnownPair";
import { matchesPairProof } from "../clearance-measuring/matchesPairProof";
import { preparePairHistory } from "../clearance-measuring/preparePairHistory";
import { wholePairReadings } from "../clearance-measuring/wholePairReadings";
import type { IPairLaw } from "./IPairLaw";
import type { IPairReading } from "./IPairReading";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Index the last check by both links and their law, retaining the order of its readings.
 * Together the readings must cover the time in question. A minimum outside that time
 * says nothing about the minimum inside it, even when its bracket crosses the cut.
 */
export function preparePairRecall(
  measured: AutoMovieKinematicsClearanceMeasuring.IMeasurements,
  resolution: number,
): (
  law: IPairLaw,
  one: ISolidUnit,
  other: ISolidUnit,
  interval: IAutoMovieMotionInterval,
  accepts?: (
    proof: AutoMovieKinematicsClearanceMeasuring.IPairProof,
    entry: AutoMovieKinematicsClearanceMeasuring.ISearchEntry | undefined,
  ) => boolean,
) => readonly IPairReading[] | null {
  if (measured.length === 0) return () => null;
  const byPair = preparePairHistory(measured, ({ a, b, statement, gap }) =>
    linkPairKey(a.body, a.link, b.body, b.link, statement, gap));

  return (
    law: IPairLaw,
    one: ISolidUnit,
    other: ISolidUnit,
    { start, end }: IAutoMovieMotionInterval,
    accepts?: (
      proof: AutoMovieKinematicsClearanceMeasuring.IPairProof,
      entry: AutoMovieKinematicsClearanceMeasuring.ISearchEntry | undefined,
    ) => boolean,
  ): readonly IPairReading[] | null => {
    // A point needs a fresh reading on its own side of the cut.
    if (one.split || other.split || start === end) return null;
    const { gap, statement } = law;
    const own = byPair(
      linkPairKey(one.body, one.link, other.body, other.link, statement, gap),
      start,
      end,
    );
    let covered = start;
    let sparse: AutoMovieKinematicsClearanceMeasuring.IUnitMeasurement[] | undefined;
    const readings: IPairReading[] = [];
    for (const entry of own) {
      const { clearance, proof } = entry;
      const { a, answer, interval, least, missing, worst, gap: asked } = clearance;
      const reversed: boolean = a.body !== one.body || a.link !== one.link;
      if (!Object.is(asked, gap) || proof === undefined ||
          !matchesPairProof(proof, one, other, law, resolution, reversed)) continue;
      if (interval.start < proof.domain.start || interval.end > proof.domain.end)
        return null;
      if (interval.start === interval.end && start <= interval.start && interval.end < end)
        return null;
      if (proof.domain.end <= start || end <= proof.domain.start) continue;
      const placement = measured.searches?.get(proof);
      if ((proof.budgeted && !placement) || (accepts && !accepts(proof, placement))) return null;
      // A search shares its placement cuts and pose allowance with every sibling.
      // Restricting even a single complete bracket can change the witnesses.
      if (placement !== undefined) {
        if (reversed || (!accepts && (placement.search.size !== 1 || placement.pair !== 0))) return null;
      } else if (answer !== "clear" && answer !== "below" && !proof.absent) return null;
      if (placement !== undefined || proof.count !== 1 || proof.index !== 0 ||
          proof.domain.start !== interval.start || proof.domain.end !== interval.end) {
        if (proof.domain.start !== start || proof.domain.end !== end) return null;
        if (interval.start === interval.end) return null;
        (sparse ??= []).push(entry);
        continue;
      }
      const duringStart: number = Math.max(start, interval.start);
      const duringEnd: number = Math.min(end, interval.end);
      if (duringStart >= duringEnd) continue;
      if (duringStart <= covered) covered = Math.max(covered, duringEnd);
      if (answer === "clear") continue;
      const during: IAutoMovieMotionInterval = {
        start: duringStart,
        end: duringEnd,
      };
      if (answer === "below") {
        if (least === null) return null;
        if (worst === null || worst < duringStart || worst > duringEnd ||
            (worst === duringEnd && duringEnd < interval.end)) return null;
      }
      const reason = proof.absent
        ? proof.absent[reversed ? 1 : 0] ?? proof.absent[reversed ? 0 : 1]
        : missing;
      readings.push(readingOf({ interval: during, answer, least, worst, missing: reason }, gap));
    }
    if (sparse !== undefined) {
      if (covered > start || readings.length > 0) return null;
      const whole = wholePairReadings(sparse, { start, end }, measured.searches);
      return whole?.flatMap((one) => one.answer === "clear" ? [] : [readingOf(one, gap)]) ?? null;
    }
    return covered >= end ? readings : null;
  };
}

/** Preserve a miss at its observed second, or the original reason it could not be tested. */
function readingOf(
  { interval, answer, least, worst, missing }: IKnownPair,
  gap: number,
): IPairReading {
  if (answer === "below" && least !== null)
    return {
      interval,
      least,
      worst,
      outcome: {
        type: "nearest",
        remains: { value: gap - least, unit: "m" },
        against: [],
      },
    };
  return {
    interval,
    least: null,
    worst: null,
    outcome: { type: "untested", missing: missing ?? "a reading of the distance" },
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

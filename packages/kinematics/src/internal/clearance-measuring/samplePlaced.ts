import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";
import {
  type AutoMoviePhysicsClearanceProof,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";

import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import type { ISampledPair } from "./ISampledPair";

/**
 * Read the distances of placed units over an interval.
 *
 * When `maxSpeed` bounds are available, uses conservative advancement (`dt = (d - gap) / (vA + vB)`)
 * to step across wide clear spans. Read unbounded chains once per picture while clear
 * and bracket crossings of a known gap to a quarter of a picture.
 *
 * @param pairs Pairs whose units all have a known way.
 * @param gapOf Metres from which on a lower bound of the distance is enough.
 * @returns One entry for each pair in their order.
 */
export function samplePlaced(
  { bodies, knots, place, slots, maxSpeed }: IPlacedUnits,
  pairs: readonly IAskedPair[],
  gapOf: (pair: IAskedPair) => number,
  interval: IAutoMovieMotionInterval,
): readonly ISampledPair[] {
  if (pairs.length === 0) return [];
  const asked: readonly AutoMoviePhysicsClearanceProof.IPair[] = pairs.map(
    (pair) => {
      const { isFirstInside, type } = pair.law;
      const [a, b] = type === "inside" && !isFirstInside
        ? [pair.b, pair.a]
        : [pair.a, pair.b];
      return {
        type: type === "inside" ? "inside" : "apart",
        a: slots[a]!,
        b: slots[b]!,
        gap: gapOf(pair),
      };
    },
  );
  const missing: (string | null)[] = asked.map(
    ({ a, b }) => bodies.faults[a] ?? bodies.faults[b] ?? null,
  );
  const places: Float64Array = new Float64Array(7 * bodies.links.length);

  if (maxSpeed === undefined || !(interval.start < interval.end)) {
    const seconds: readonly number[] = seenSeconds(interval, knots);
    const distances: readonly Float64Array[] = pairs.map(
      () => new Float64Array(seconds.length),
    );
    for (let index: number = 0; index < seconds.length; ++index) {
      const open: number[] = [];
      for (let p: number = 0; p < asked.length; ++p)
        if (missing[p] === null) open.push(p);
      if (open.length === 0) break;
      place(seconds[index]!, places);
      const read = AutoMoviePhysicsClearanceReading.read({
        bodies,
        places,
        pairs: open.map((pair) => asked[pair]!),
        near: 0,
      });
      if (!read.success)
        for (const { reason, segments } of read.errors)
          missing[open[Number(segments[1])]!] = reason;
      for (let n: number = 0; n < read.value.length; ++n) {
        const one = read.value[n];
        if (one !== null) distances[open[n]!]![index] = one.distance;
      }
    }
    return pairs.map((pair, number) => ({
      pair,
      missing: missing[number]!,
      seconds,
      distances: distances[number]!,
    }));
  }

  // Conservative-advancement adaptive sampling between curve knots, scheduled per pair.
  const borders: readonly number[] = [
    ...new Set([
      interval.start,
      ...Array.from(knots).filter((k) => k > interval.start && k < interval.end).sort((a, b) => a - b),
      interval.end,
    ]),
  ];
  // Bracket a crossing within a quarter of a picture without losing the midpoint.
  const step: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
  const pairSeconds: number[][] = pairs.map(() => []);
  const pairDistances: number[][] = pairs.map(() => []);
  const nextTime: Float64Array = new Float64Array(pairs.length);

  const evalDue = (second: number, due: readonly number[]): (number | null)[] => {
    place(second, places);
    const read = AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: due.map((pair) => asked[pair]!),
      near: 0,
    });
    if (!read.success)
      for (const { reason, segments } of read.errors)
        missing[due[Number(segments[1])]!] = reason;
    const dists: (number | null)[] = new Array(due.length).fill(null);
    for (let n: number = 0; n < read.value.length; ++n) {
      const p: number = due[n]!;
      const one = read.value[n];
      const dist: number | null = one !== null ? one.distance : null;
      dists[n] = dist;
      pairSeconds[p]!.push(second);
      pairDistances[p]!.push(dist ?? 0);
    }
    return dists;
  };

  for (let b: number = 0; b < borders.length - 1; ++b) {
    const from: number = borders[b]!;
    const to: number = borders[b + 1]!;
    const middle: number = from + (to - from) / 2;
    for (let p: number = 0; p < pairs.length; ++p)
      nextTime[p] = missing[p] === null ? from : to;
    for (;;) {
      let t: number = Infinity;
      for (let p: number = 0; p < pairs.length; ++p) {
        if (missing[p] !== null) continue;
        const candidate: number = nextTime[p]!;
        if (candidate < to && candidate < t) t = candidate;
      }
      if (!(t < to)) break;
      const due: number[] = [];
      for (let p: number = 0; p < pairs.length; ++p)
        if (missing[p] === null && nextTime[p]! <= t) due.push(p);
      if (due.length === 0) break;
      const dists: (number | null)[] = evalDue(t, due);
      const until: number = t < middle ? middle : to;
      for (let n: number = 0; n < due.length; ++n) {
        const p: number = due[n]!;
        if (missing[p] !== null) {
          nextTime[p] = to;
          continue;
        }
        const dist: number | null = dists[n] ?? null;
        let safeDt: number = until - t;
        if (dist === null) {
          safeDt = Math.min(safeDt, AutoMovieGeometryMotionSampling.FRAME_STEP);
        } else {
          const limit: number = asked[p]!.gap;
          const slack: number = pairs[p]!.law.slack;
          const clearance: number = dist - limit;
          if (clearance > 0) {
            const speedSum: number = maxSpeed(pairs[p]!.a, t, to) + maxSpeed(pairs[p]!.b, t, to);
            if (speedSum > 0) {
              if (!(speedSum < Infinity)) {
                safeDt = Math.min(safeDt, AutoMovieGeometryMotionSampling.FRAME_STEP);
              } else {
                // Certified conservative step proving dist(tau) >= limit - slack on [t, t + dt] without a floor above the certified bound.
                const certified: number = slack > 0
                  ? (clearance + slack) / speedSum
                  : Math.max(1e-6, clearance / speedSum);
                if (certified < safeDt) safeDt = certified;
              }
            }
          } else if (dist < limit - slack) {
            safeDt = Math.min(safeDt, step);
          } else {
            const speedSum: number = maxSpeed(pairs[p]!.a, t, to) + maxSpeed(pairs[p]!.b, t, to);
            if (speedSum > 0) {
              if (!(speedSum < Infinity)) {
                safeDt = Math.min(safeDt, step);
              } else {
                const margin: number = dist - (limit - slack);
                const certified: number = Math.max(
                  margin / speedSum,
                  slack > 0 ? slack / (4 * speedSum) : 1e-6,
                );
                safeDt = Math.min(safeDt, step, certified);
              }
            }
          }
        }
        const candidate: number = t + safeDt;
        nextTime[p] = candidate > t && candidate < until ? candidate : until;
      }
    }
  }
  const tailDue: number[] = [];
  for (let p: number = 0; p < pairs.length; ++p) {
    if (missing[p] !== null) continue;
    const secs: number[] = pairSeconds[p]!;
    if (secs.length === 0 || secs[secs.length - 1] !== interval.end)
      tailDue.push(p);
  }
  if (tailDue.length > 0) evalDue(interval.end, tailDue);

  return pairs.map((pair, number) => ({
    pair,
    missing: missing[number]!,
    seconds: pairSeconds[number]!,
    distances: Float64Array.from(pairDistances[number]!),
  }));
}

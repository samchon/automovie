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

  // Conservative-advancement adaptive sampling between curve knots.
  const borders: readonly number[] = [
    ...new Set([
      interval.start,
      ...Array.from(knots).filter((k) => k > interval.start && k < interval.end).sort((a, b) => a - b),
      interval.end,
    ]),
  ];
  // Bracket a crossing within a quarter of a picture without losing the midpoint.
  const step: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
  const sampledSeconds: number[] = [];
  const sampledRows: number[][] = pairs.map(() => []);

  const evalAt = (second: number): readonly (number | null)[] | null => {
    const open: number[] = [];
    for (let p: number = 0; p < asked.length; ++p)
      if (missing[p] === null) open.push(p);
    if (open.length === 0) return null;
    place(second, places);
    const read = AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: open.map((pair) => asked[pair]!),
      near: 0,
    });
    if (!read.success)
      for (const { reason, segments } of read.errors)
        missing[open[Number(segments[1])]!] = reason;
    const row: (number | null)[] = new Array(pairs.length).fill(null);
    for (let n: number = 0; n < read.value.length; ++n) {
      const one = read.value[n];
      if (one !== null) row[open[n]!] = one.distance;
    }
    sampledSeconds.push(second);
    for (let p: number = 0; p < pairs.length; ++p)
      sampledRows[p]!.push(row[p] ?? 0);
    return row;
  };

  for (let b: number = 0; b < borders.length - 1; ++b) {
    const from: number = borders[b]!;
    const to: number = borders[b + 1]!;
    const middle: number = from + (to - from) / 2;
    let t: number = from;
    while (t < to) {
      const row = b > 0 && t === from && sampledSeconds.length > 0 && sampledSeconds[sampledSeconds.length - 1] === t
        ? sampledRows.map((r) => r[r.length - 1]!)
        : evalAt(t);
      if (row === null) break;
      // Compute conservative safe step across all open pairs.
      const until: number = t < middle ? middle : to;
      let safeDt: number = until - t;
      for (let p: number = 0; p < pairs.length; ++p) {
        if (missing[p] !== null) continue;
        const dist: number | null = row[p] ?? null;
        if (dist === null) {
          safeDt = Math.min(safeDt, AutoMovieGeometryMotionSampling.FRAME_STEP);
          continue;
        }
        const clearance: number = dist - asked[p]!.gap;
        if (clearance <= 0) {
          safeDt = Math.min(safeDt, step);
          continue;
        }
        const speedSum: number = maxSpeed(pairs[p]!.a, t, to) + maxSpeed(pairs[p]!.b, t, to);
        if (speedSum <= 0) continue;
        if (!(speedSum < Infinity)) {
          safeDt = Math.min(safeDt, AutoMovieGeometryMotionSampling.FRAME_STEP);
          continue;
        }
        const dt: number = Math.max(step, clearance / speedSum);
        if (dt < safeDt) safeDt = dt;
      }
      const nextT: number = t + safeDt;
      t = nextT > t && nextT < until ? nextT : until;
    }
  }
  if (sampledSeconds.length === 0 || sampledSeconds[sampledSeconds.length - 1] !== interval.end)
    evalAt(interval.end);

  return pairs.map((pair, number) => ({
    pair,
    missing: missing[number]!,
    seconds: sampledSeconds,
    distances: Float64Array.from(sampledRows[number]!),
  }));
}

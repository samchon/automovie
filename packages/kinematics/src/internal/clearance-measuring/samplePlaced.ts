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
  const uncertifiedStart: Float64Array = new Float64Array(pairs.length);
  const uncertifiedDist: Float64Array = new Float64Array(pairs.length);
  const uncertifiedSpeed: Float64Array = new Float64Array(pairs.length);
  const hasUncertified: Uint8Array = new Uint8Array(pairs.length);
  const hasBreach: Uint8Array = new Uint8Array(pairs.length);
  const uncertifiedGrazing: Uint8Array = new Uint8Array(pairs.length);

  /** First exact global film frame strictly after `t`, immune to binary64 `t / frameStep` rounding. */
  const nextFilmFrame = (t: number, frameStep: number): number => {
    let k: number = Math.floor(t / frameStep);
    while (k * frameStep <= t) ++k;
    return k * frameStep;
  };

  const evalDue = (second: number, due: readonly number[]): (number | null)[] => {
    const fresh: number[] = [];
    const dists: (number | null)[] = new Array(due.length).fill(null);
    const freshSlots: number[] = [];
    for (let n: number = 0; n < due.length; ++n) {
      const p: number = due[n]!;
      const secs: number[] = pairSeconds[p]!;
      if (secs.length > 0 && secs[secs.length - 1] === second) {
        dists[n] = pairDistances[p]![secs.length - 1]!;
      } else {
        fresh.push(p);
        freshSlots.push(n);
      }
    }
    if (fresh.length === 0) return dists;
    place(second, places);
    const read = AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: fresh.map((pair) => asked[pair]!),
      near: 0,
    });
    if (!read.success)
      for (const { reason, segments } of read.errors)
        missing[fresh[Number(segments[1])]!] = reason;
    for (let n: number = 0; n < read.value.length; ++n) {
      const p: number = fresh[n]!;
      const one = read.value[n];
      const dist: number | null = one !== null ? one.distance : null;
      dists[freshSlots[n]!] = dist;
      if (dist !== null && dist < pairs[p]!.law.gap - pairs[p]!.law.slack)
        hasBreach[p] = 1;
      pairSeconds[p]!.push(second);
      pairDistances[p]!.push(dist ?? 0);
    }
    return dists;
  };

  /**
   * Bisect an uncertified grazing sub-interval `[a, b]` against `breach = law.gap - law.slack`
   * until every sub-span is Lipschitz-certified clear, finds a breach, or hits depth / per-span budget.
   * Returns `true` when bisection stopped early due to budget exhaustion or a physics read fault.
   */
  const verifyInterval = (
    p: number,
    a: number,
    distA: number,
    b: number,
    distB: number,
    breach: number,
    speedSum: number,
    depth: number,
    budget: { left: number },
  ): boolean => {
    if (missing[p] !== null) return true;
    if (distA < breach || distB < breach) return false;
    // Exact Lipschitz lower bound on [a, b]: dist(tau) >= 0.5 * (distA + distB - speedSum * (b - a)).
    if (distA + distB - speedSum * (b - a) >= 2 * breach) return false;
    const mid: number = a + (b - a) / 2;
    if (depth >= MAX_BISECT_DEPTH || budget.left <= 0 || !(mid > a && mid < b)) {
      uncertifiedGrazing[p] = 1;
      return true;
    }
    --budget.left;
    const [distMid] = evalDue(mid, [p]);
    if (missing[p] !== null || distMid === null) return true;
    if (distMid < breach) return false;
    const leftUnresolved: boolean = verifyInterval(
      p,
      a,
      distA,
      mid,
      distMid,
      breach,
      speedSum,
      depth + 1,
      budget,
    );
    const rightUnresolved: boolean = verifyInterval(
      p,
      mid,
      distMid,
      b,
      distB,
      breach,
      speedSum,
      depth + 1,
      budget,
    );
    return leftUnresolved || rightUnresolved;
  };

  for (let b: number = 0; b < borders.length - 1; ++b) {
    const from: number = borders[b]!;
    const to: number = borders[b + 1]!;
    const middle: number = from + (to - from) / 2;
    for (let p: number = 0; p < pairs.length; ++p) {
      nextTime[p] = missing[p] === null ? from : to;
      hasUncertified[p] = 0;
    }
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
          hasUncertified[p] = 0;
          continue;
        }
        const dist: number | null = dists[n] ?? null;
        const displayGap: number = asked[p]!.gap;
        const lawGap: number = pairs[p]!.law.gap;
        const slack: number = pairs[p]!.law.slack;
        const breach: number = lawGap - slack;
        if (hasUncertified[p] === 1 && dist !== null) {
          hasUncertified[p] = 0;
          verifyInterval(
            p,
            uncertifiedStart[p]!,
            uncertifiedDist[p]!,
            t,
            dist,
            breach,
            uncertifiedSpeed[p]!,
            0,
            { left: MAX_SPAN_BISECT_EVALS },
          );
          if (missing[p] !== null) {
            nextTime[p] = to;
            continue;
          }
        }
        let safeDt: number = until - t;
        let speedForCert: number = 0;
        let exactCandidate: number | null = null;
        if (dist === null) {
          safeDt = Math.min(safeDt, AutoMovieGeometryMotionSampling.FRAME_STEP);
        } else if (dist < breach) {
          // Already violating law.gap - slack: bracket at quarter-frame step without skipping global film frames.
          const frameStep: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
          const nextFrame: number = nextFilmFrame(t, frameStep);
          if (nextFrame > t && nextFrame < until && nextFrame - t <= step)
            exactCandidate = nextFrame;
          else safeDt = Math.min(safeDt, step);
        } else {
          const speedSum: number = maxSpeed(pairs[p]!.a, t, to) + maxSpeed(pairs[p]!.b, t, to);
          speedForCert = speedSum;
          if (speedSum <= 0) {
            // Stationary over [t, to]: certified clear all the way to `until`.
          } else if (!(speedSum < Infinity)) {
            // Unbounded speed: always hit exact global film frames (counted from t = 0) to match seenSeconds.
            const frameStep: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
            const nextFrame: number = nextFilmFrame(t, frameStep);
            const dtToFrame: number = nextFrame > t ? nextFrame - t : frameStep;
            if (dist > displayGap) {
              if (nextFrame > t && nextFrame < until) exactCandidate = nextFrame;
              else safeDt = Math.min(safeDt, dtToFrame);
            } else if (dtToFrame <= step && nextFrame > t && nextFrame < until) {
              exactCandidate = nextFrame;
            } else {
              safeDt = Math.min(safeDt, step);
            }
          } else if (dist > lawGap && slack > 0) {
            // Certified conservative step proving dist(tau) >= law.gap - slack on [t, t + dt].
            const certified: number = (dist - breach) / speedSum;
            if (certified < step / 4 && safeDt > certified) {
              // Avoid Zeno micro-steps near grazing: probe one quarter-frame and bisect soundly.
              safeDt = Math.min(safeDt, step);
              hasUncertified[p] = 1;
              uncertifiedStart[p] = t;
              uncertifiedDist[p] = dist;
              uncertifiedSpeed[p] = speedSum;
            } else {
              if (certified < safeDt) safeDt = certified;
              // Inside an inflated near-reporting display band, keep quarter-frame resolution without exceeding `certified`.
              if (dist < displayGap - slack && step < safeDt) safeDt = step;
            }
          } else {
            // Inside the grazing band [breach, lawGap] or zero-slack: advance a bounded probe and bisect if not Lipschitz-certified clear.
            safeDt = Math.min(safeDt, step);
            hasUncertified[p] = 1;
            uncertifiedStart[p] = t;
            uncertifiedDist[p] = dist;
            uncertifiedSpeed[p] = speedSum;
          }
        }
        let candidate: number = exactCandidate ?? t + safeDt;
        if (
          exactCandidate === null &&
          hasUncertified[p] === 0 &&
          speedForCert > 0 &&
          speedForCert < Infinity &&
          safeDt >= step &&
          candidate < until
        ) {
          // Snap conservatively down onto the shared quarter-frame grid so clear pairs batch on common timestamps.
          const snapped: number = from + Math.floor((candidate - from) / step) * step;
          if (snapped > t) candidate = snapped;
        }
        if (!(candidate > t)) {
          if (
            dist !== null &&
            dist >= breach &&
            speedForCert > 0 &&
            speedForCert < Infinity
          ) {
            hasUncertified[p] = 1;
            uncertifiedStart[p] = t;
            uncertifiedDist[p] = dist;
            uncertifiedSpeed[p] = speedForCert;
          }
          candidate = t + step;
        }
        nextTime[p] = candidate > t && candidate < until ? candidate : until;
      }
    }
    // Verify any uncertified tail step ending at `to` once `to` is sampled (or at span boundary).
    const boundaryDue: number[] = [];
    for (let p: number = 0; p < pairs.length; ++p)
      if (missing[p] === null && hasUncertified[p] === 1) boundaryDue.push(p);
    if (boundaryDue.length > 0) {
      const dists: (number | null)[] = evalDue(to, boundaryDue);
      for (let n: number = 0; n < boundaryDue.length; ++n) {
        const p: number = boundaryDue[n]!;
        hasUncertified[p] = 0;
        const dist: number | null = dists[n] ?? null;
        if (missing[p] === null && dist !== null) {
          const breach: number = pairs[p]!.law.gap - pairs[p]!.law.slack;
          verifyInterval(
            p,
            uncertifiedStart[p]!,
            uncertifiedDist[p]!,
            to,
            dist,
            breach,
            uncertifiedSpeed[p]!,
            0,
            { left: MAX_SPAN_BISECT_EVALS },
          );
        }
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

  return pairs.map((pair, number) => {
    const secs: number[] = pairSeconds[number]!;
    const dists: number[] = pairDistances[number]!;
    const pairMissing: string | null =
      missing[number] ??
      (hasBreach[number] === 0 && uncertifiedGrazing[number] === 1
        ? "Clearance could not be certified across a grazing interval."
        : null);
    // Ensure strictly rising chronological order when bisection or knot boundaries added samples.
    let sorted: boolean = true;
    for (let i: number = 1; i < secs.length; ++i) {
      if (secs[i]! <= secs[i - 1]!) {
        sorted = false;
        break;
      }
    }
    if (!sorted) {
      const order: number[] = Array.from({ length: secs.length }, (_, i) => i).sort(
        (i, j) => secs[i]! - secs[j]!,
      );
      const outSecs: number[] = [];
      const outDists: number[] = [];
      for (let k: number = 0; k < order.length; ++k) {
        const idx: number = order[k]!;
        if (outSecs.length > 0 && secs[idx] === outSecs[outSecs.length - 1]) {
          outDists[outDists.length - 1] = Math.min(outDists[outDists.length - 1]!, dists[idx]!);
        } else {
          outSecs.push(secs[idx]!);
          outDists.push(dists[idx]!);
        }
      }
      return {
        pair,
        missing: pairMissing,
        seconds: outSecs,
        distances: Float64Array.from(outDists),
      };
    }
    return {
      pair,
      missing: pairMissing,
      seconds: secs,
      distances: Float64Array.from(dists),
    };
  });
}

/** Maximum bisection depth on an uncertified grazing span before reporting undecided. */
const MAX_BISECT_DEPTH: number = 10;

/** Maximum midpoint evaluations per uncertified quarter-frame span before reporting undecided. */
const MAX_SPAN_BISECT_EVALS: number = 64;

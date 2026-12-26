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
 * scheduled through a deterministic due-time min-heap so inactive pairs are never scanned at
 * unrelated timestamps, and batches equal-time midpoint verifications across grazing pairs.
 * Unbounded chains read once per picture while clear and bracket crossings of a known gap to a
 * quarter of a picture.
 *
 * @param pairs Pairs whose units all have a known way.
 * @param gapOf Metres from which on a lower bound of the distance is enough.
 * @returns One entry for each pair in their order.
 */
export function samplePlaced(
  { bodies, knots, place, slots, maxSpeed, prepareSpeedSpan }: IPlacedUnits,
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

  // Conservative-advancement adaptive sampling between curve knots, scheduled via due-time min-heap.
  const borders: readonly number[] = [
    ...new Set([
      interval.start,
      ...Array.from(knots)
        .filter((k) => k > interval.start && k < interval.end)
        .sort((a, b) => a - b),
      interval.end,
    ]),
  ];
  // Bracket a crossing within a quarter of a picture without losing the midpoint.
  const frameStep: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
  const step: number = frameStep / 4;
  const halfStep: number = step / 2;
  const quarterStep: number = step / 4;
  const pairCount: number = pairs.length;
  const pairSeconds: number[][] = pairs.map(() => []);
  const pairDistances: number[][] = pairs.map(() => []);
  const uncertifiedStart: Float64Array = new Float64Array(pairCount);
  const uncertifiedDist: Float64Array = new Float64Array(pairCount);
  const uncertifiedSpeed: Float64Array = new Float64Array(pairCount);
  const hasUncertified: Uint8Array = new Uint8Array(pairCount);
  const hasBreach: Uint8Array = new Uint8Array(pairCount);
  const uncertifiedGrazing: Uint8Array = new Uint8Array(pairCount);
  const pairBisectBudget: Int32Array = new Int32Array(pairCount).fill(
    MAX_PAIR_BISECT_EVALS,
  );
  // Track the furthest timestamp already sampled per pair so border endpoints
  // are never re-evaluated after bisection appends earlier midpoints.
  const maxSampleTime: Float64Array = new Float64Array(pairCount).fill(-Infinity);
  const maxSampleDist: Float64Array = new Float64Array(pairCount);
  // Per-pair abort flag for the current batched bisection pass.
  const stoppedVerify: Uint8Array = new Uint8Array(pairCount);
  // Call-scoped per-step speed sharing across all due pairs at the active `(t, to)` step.
  const stepSpeeds: Float64Array = new Float64Array(slots.length);
  const stepSpeedStamp: Int32Array = new Int32Array(slots.length);
  let speedStepId: number = 0;
  let placesAt: number = NaN;

  // Compact deterministic min-heap keyed by `(time, pair)` for due pairs in `[from, to)`.
  const heapPairs: Int32Array = new Int32Array(pairCount);
  const heapTimes: Float64Array = new Float64Array(pairCount);
  let heapSize: number = 0;

  const pushDue = (pairIndex: number, time: number): void => {
    let idx: number = heapSize++;
    while (idx > 0) {
      const parent: number = (idx - 1) >>> 1;
      const parentTime: number = heapTimes[parent]!;
      const parentPair: number = heapPairs[parent]!;
      if (parentTime < time || (parentTime === time && parentPair < pairIndex))
        break;
      heapTimes[idx] = parentTime;
      heapPairs[idx] = parentPair;
      idx = parent;
    }
    heapTimes[idx] = time;
    heapPairs[idx] = pairIndex;
  };

  const popDue = (): number => {
    const top: number = heapPairs[0]!;
    const lastIdx: number = --heapSize;
    if (lastIdx > 0) {
      const lastTime: number = heapTimes[lastIdx]!;
      const lastPair: number = heapPairs[lastIdx]!;
      let idx: number = 0;
      const half: number = lastIdx >>> 1;
      while (idx < half) {
        let child: number = (idx << 1) + 1;
        const right: number = child + 1;
        let childTime: number = heapTimes[child]!;
        let childPair: number = heapPairs[child]!;
        if (right < lastIdx) {
          const rightTime: number = heapTimes[right]!;
          const rightPair: number = heapPairs[right]!;
          if (
            rightTime < childTime ||
            (rightTime === childTime && rightPair < childPair)
          ) {
            child = right;
            childTime = rightTime;
            childPair = rightPair;
          }
        }
        if (lastTime < childTime || (lastTime === childTime && lastPair < childPair))
          break;
        heapTimes[idx] = childTime;
        heapPairs[idx] = childPair;
        idx = child;
      }
      heapTimes[idx] = lastTime;
      heapPairs[idx] = lastPair;
    }
    return top;
  };

  /** First exact global film frame strictly after `t`, immune to binary64 `t / frameStep` rounding. */
  const nextFilmFrame = (t: number, size: number): number => {
    let k: number = Math.floor(t / size);
    while (k * size <= t) ++k;
    return k * size;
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
      } else if (maxSampleTime[p] === second) {
        dists[n] = maxSampleDist[p]!;
      } else {
        fresh.push(p);
        freshSlots.push(n);
      }
    }
    if (fresh.length === 0) return dists;
    place(second, places);
    placesAt = second;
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
      if (dist !== null) {
        if (dist < pairs[p]!.law.gap - pairs[p]!.law.slack)
          hasBreach[p] = 1;
        if (second > maxSampleTime[p]!) {
          maxSampleTime[p] = second;
          maxSampleDist[p] = dist;
        }
      }
      pairSeconds[p]!.push(second);
      pairDistances[p]!.push(dist ?? 0);
    }
    return dists;
  };

  /**
   * Verify a batch of uncertified grazing spans `[a, b]` against `breach = law.gap - law.slack`
   * using a min-heap ordered by `(mid, pair)`. Ordering by `mid` ascending performs left-first
   * depth descent per pair (stopping early on depth/budget exhaustion) while lockstep-batching
   * all pairs sharing the same midpoint into one `place()` + narrowphase read.
   */
  const verifyBatched = (initial: readonly IVerifySpan[]): void => {
    if (initial.length === 0) return;
    const vHeap: IVerifySpan[] = [];
    const pushVerify = (span: IVerifySpan): void => {
      let idx: number = vHeap.length;
      vHeap.push(span);
      while (idx > 0) {
        const parent: number = (idx - 1) >>> 1;
        const pSpan: IVerifySpan = vHeap[parent]!;
        if (
          pSpan.mid < span.mid ||
          (pSpan.mid === span.mid && pSpan.p < span.p)
        )
          break;
        vHeap[idx] = pSpan;
        idx = parent;
      }
      vHeap[idx] = span;
    };
    const popVerify = (): IVerifySpan => {
      const top: IVerifySpan = vHeap[0]!;
      const last: IVerifySpan = vHeap.pop()!;
      const len: number = vHeap.length;
      if (len > 0) {
        let idx: number = 0;
        const half: number = len >>> 1;
        while (idx < half) {
          let child: number = (idx << 1) + 1;
          const right: number = child + 1;
          let cSpan: IVerifySpan = vHeap[child]!;
          if (right < len) {
            const rSpan: IVerifySpan = vHeap[right]!;
            if (
              rSpan.mid < cSpan.mid ||
              (rSpan.mid === cSpan.mid && rSpan.p < cSpan.p)
            ) {
              child = right;
              cSpan = rSpan;
            }
          }
          if (
            last.mid < cSpan.mid ||
            (last.mid === cSpan.mid && last.p < cSpan.p)
          )
            break;
          vHeap[idx] = cSpan;
          idx = child;
        }
        vHeap[idx] = last;
      }
      return top;
    };
    const enqueueSpan = (
      p: number,
      a: number,
      distA: number,
      b: number,
      distB: number,
      breach: number,
      speedSum: number,
      depth: number,
    ): void => {
      if (stoppedVerify[p] === 1 || missing[p] !== null) return;
      if (distA < breach || distB < breach) return;
      // Exact Lipschitz lower bound on [a, b]: dist(tau) >= 0.5 * (distA + distB - speedSum * (b - a)).
      if (distA + distB - speedSum * (b - a) >= 2 * breach) return;
      const mid: number = a + (b - a) / 2;
      if (depth >= MAX_BISECT_DEPTH || !(mid > a && mid < b)) {
        uncertifiedGrazing[p] = 1;
        stoppedVerify[p] = 1;
        return;
      }
      pushVerify({ p, a, distA, b, distB, breach, speedSum, depth, mid });
    };

    for (let i: number = 0; i < initial.length; ++i) {
      const span: IVerifySpan = initial[i]!;
      stoppedVerify[span.p] = 0;
      enqueueSpan(
        span.p,
        span.a,
        span.distA,
        span.b,
        span.distB,
        span.breach,
        span.speedSum,
        span.depth,
      );
    }

    const batch: IVerifySpan[] = [];
    const activeSpans: IVerifySpan[] = [];
    const evalPairs: number[] = [];
    while (vHeap.length > 0) {
      const mid: number = vHeap[0]!.mid;
      batch.length = 0;
      while (vHeap.length > 0 && vHeap[0]!.mid === mid)
        batch.push(popVerify());
      activeSpans.length = 0;
      evalPairs.length = 0;
      for (let i: number = 0; i < batch.length; ++i) {
        const span: IVerifySpan = batch[i]!;
        const p: number = span.p;
        if (stoppedVerify[p] === 1 || missing[p] !== null) continue;
        if (pairBisectBudget[p]! <= 0) {
          uncertifiedGrazing[p] = 1;
          stoppedVerify[p] = 1;
          continue;
        }
        pairBisectBudget[p] = pairBisectBudget[p]! - 1;
        activeSpans.push(span);
        evalPairs.push(p);
      }
      if (evalPairs.length === 0) continue;
      const dists: (number | null)[] = evalDue(mid, evalPairs);
      for (let i: number = 0; i < activeSpans.length; ++i) {
        const span: IVerifySpan = activeSpans[i]!;
        const p: number = span.p;
        const distMid: number | null = dists[i] ?? null;
        if (missing[p] !== null || distMid === null) {
          stoppedVerify[p] = 1;
          continue;
        }
        if (distMid < span.breach) continue;
        enqueueSpan(
          p,
          span.a,
          span.distA,
          mid,
          distMid,
          span.breach,
          span.speedSum,
          span.depth + 1,
        );
        if (stoppedVerify[p] === 0)
          enqueueSpan(
            p,
            mid,
            distMid,
            span.b,
            span.distB,
            span.breach,
            span.speedSum,
            span.depth + 1,
          );
      }
    }
    for (let i: number = 0; i < initial.length; ++i)
      stoppedVerify[initial[i]!.p] = 0;
  };

  const due: number[] = [];
  const pendingVerify: IVerifySpan[] = [];
  const tailUncertified: number[] = [];

  for (let b: number = 0; b < borders.length - 1; ++b) {
    const from: number = borders[b]!;
    const to: number = borders[b + 1]!;
    const middle: number = from + (to - from) / 2;
    heapSize = 0;
    tailUncertified.length = 0;
    for (let p: number = 0; p < pairCount; ++p) {
      hasUncertified[p] = 0;
      if (missing[p] === null) {
        // Ascending pair order at identical timestamp `from` already satisfies the min-heap invariant.
        heapPairs[heapSize] = p;
        heapTimes[heapSize] = from;
        ++heapSize;
      }
    }
    while (heapSize > 0 && heapTimes[0]! < to) {
      const t: number = heapTimes[0]!;
      due.length = 0;
      while (heapSize > 0 && heapTimes[0]! <= t) {
        const p: number = popDue();
        if (missing[p] === null) due.push(p);
      }
      if (due.length === 0) continue;
      const dists: (number | null)[] = evalDue(t, due);
      const until: number = t < middle ? middle : to;

      // Batch-verify all grazing spans that just ended at `t` before scheduling the next step.
      pendingVerify.length = 0;
      for (let n: number = 0; n < due.length; ++n) {
        const p: number = due[n]!;
        if (missing[p] !== null) {
          hasUncertified[p] = 0;
          continue;
        }
        const dist: number | null = dists[n] ?? null;
        if (hasUncertified[p] === 1 && dist !== null) {
          hasUncertified[p] = 0;
          const breach: number = pairs[p]!.law.gap - pairs[p]!.law.slack;
          pendingVerify.push({
            p,
            a: uncertifiedStart[p]!,
            distA: uncertifiedDist[p]!,
            b: t,
            distB: dist,
            breach,
            speedSum: uncertifiedSpeed[p]!,
            depth: 0,
            mid: 0,
          });
        }
      }
      if (pendingVerify.length > 0) verifyBatched(pendingVerify);

      // Share each unit's speed certificate across all pairs evaluated at this active `(t, to)` step.
      if (speedStepId >= 0x7ffffffe) {
        stepSpeedStamp.fill(0);
        speedStepId = 0;
      }
      const stepId: number = ++speedStepId;
      let readSpanSpeed: ((unit: number) => number) | null = null;
      const speedAtStep = (unit: number): number => {
        if (stepSpeedStamp[unit] === stepId) return stepSpeeds[unit]!;
        if (readSpanSpeed === null) {
          readSpanSpeed = prepareSpeedSpan
            ? prepareSpeedSpan(
                t,
                to,
                placesAt === t ? places : undefined,
              )
            : (u) => maxSpeed(u, t, to);
        }
        const value: number = readSpanSpeed(unit);
        stepSpeeds[unit] = value;
        stepSpeedStamp[unit] = stepId;
        return value;
      };

      for (let n: number = 0; n < due.length; ++n) {
        const p: number = due[n]!;
        if (missing[p] !== null) {
          hasUncertified[p] = 0;
          continue;
        }
        const dist: number | null = dists[n] ?? null;
        const displayGap: number = asked[p]!.gap;
        const lawGap: number = pairs[p]!.law.gap;
        const slack: number = pairs[p]!.law.slack;
        const breach: number = lawGap - slack;
        let safeDt: number = until - t;
        let speedForCert: number = 0;
        let exactCandidate: number | null = null;
        if (dist === null) {
          safeDt = Math.min(safeDt, frameStep);
        } else if (dist < breach) {
          // Already violating law.gap - slack: bracket at quarter-frame step without skipping global film frames.
          const nextFrame: number = nextFilmFrame(t, frameStep);
          if (nextFrame > t && nextFrame < until && nextFrame - t <= step)
            exactCandidate = nextFrame;
          else safeDt = Math.min(safeDt, step);
        } else {
          const speedSum: number =
            speedAtStep(pairs[p]!.a) + speedAtStep(pairs[p]!.b);
          speedForCert = speedSum;
          if (speedSum <= 0) {
            // Stationary over [t, to]: certified clear all the way to `until`.
          } else if (!(speedSum < Infinity)) {
            // Unbounded speed: always hit exact global film frames (counted from t = 0) to match seenSeconds.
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
            if (certified < quarterStep && safeDt > certified) {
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
          safeDt >= quarterStep &&
          candidate < until
        ) {
          // Snap conservatively down onto the coarsest fitting dyadic sub-grid (`step`, `step/2`, `step/4`)
          // so clear pairs synchronize onto shared probe timestamps without violating Lipschitz soundness.
          const snapGrid: number =
            safeDt >= step ? step : safeDt >= halfStep ? halfStep : quarterStep;
          const snapped: number =
            from + Math.floor((candidate - from) / snapGrid) * snapGrid;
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
        const nextT: number = candidate > t && candidate < until ? candidate : until;
        if (nextT < to) {
          pushDue(p, nextT);
        } else if (hasUncertified[p] === 1) {
          tailUncertified.push(p);
        }
      }
    }
    // Verify any uncertified tail step ending at `to` once `to` is sampled (or at span boundary).
    if (tailUncertified.length > 0) {
      const boundaryDue: number[] = [];
      for (let i: number = 0; i < tailUncertified.length; ++i) {
        const p: number = tailUncertified[i]!;
        if (missing[p] === null && hasUncertified[p] === 1)
          boundaryDue.push(p);
      }
      if (boundaryDue.length > 0) {
        if (boundaryDue.length > 1) boundaryDue.sort((a, c) => a - c);
        const dists: (number | null)[] = evalDue(to, boundaryDue);
        pendingVerify.length = 0;
        for (let n: number = 0; n < boundaryDue.length; ++n) {
          const p: number = boundaryDue[n]!;
          hasUncertified[p] = 0;
          const dist: number | null = dists[n] ?? null;
          if (missing[p] === null && dist !== null) {
            const breach: number = pairs[p]!.law.gap - pairs[p]!.law.slack;
            pendingVerify.push({
              p,
              a: uncertifiedStart[p]!,
              distA: uncertifiedDist[p]!,
              b: to,
              distB: dist,
              breach,
              speedSum: uncertifiedSpeed[p]!,
              depth: 0,
              mid: 0,
            });
          }
        }
        if (pendingVerify.length > 0) verifyBatched(pendingVerify);
      }
    }
  }
  const tailDue: number[] = [];
  for (let p: number = 0; p < pairCount; ++p) {
    if (missing[p] !== null) continue;
    if (maxSampleTime[p] !== interval.end) tailDue.push(p);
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

/** One uncertified grazing sub-interval queued in the equal-time bisection batch. */
interface IVerifySpan {
  readonly p: number;
  readonly a: number;
  readonly distA: number;
  readonly b: number;
  readonly distB: number;
  readonly breach: number;
  readonly speedSum: number;
  readonly depth: number;
  readonly mid: number;
}

/** Maximum bisection depth on an uncertified grazing span before reporting undecided. */
const MAX_BISECT_DEPTH: number = 10;

/** Maximum midpoint evaluations per pair across grazing spans before reporting undecided. */
const MAX_PAIR_BISECT_EVALS: number = 64;

import type { IAutoMovieStagingResult } from "@automovie/interface";

import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRow } from "./ITimingRow";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { cellRows } from "./cellRows";
import { profilePieces } from "./profilePieces";
import { profileRun } from "./profileRun";
import { refusePath } from "./refusePath";
import { refuseStill } from "./refuseStill";
import { sweepForward } from "./sweepForward";
import { timingGrid } from "./timingGrid";

/**
 * The fastest pace of curves that bend: one sweep back, one forward.
 *
 * The sweep back finds for each place the squared rates from which the end can still be
 * reached within all limits. The sweep forward takes the greatest of them at each step,
 * and for the slowest pace the least.
 *
 * @reference [TOPP-RA](https://github.com/hungpham2511/toppra): backward controllable rate intervals and forward greedy pass.
 */
export function sweepRun(
  tracks: readonly ITimingTrack[],
  { from, to, start, end }: ITimingStretch,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingRun> {
  const places: readonly number[] = timingGrid(tracks, from, to);
  const count: number = places.length - 1;
  const rows: (readonly ITimingRow[])[] = new Array<readonly ITimingRow[]>(
    count,
  );
  const least: number[] = new Array<number>(count + 1);
  const most: number[] = new Array<number>(count + 1);
  least[count] = end * end;
  most[count] = end * end;
  // Reusable linear scratch buffers for O(M log M) lower/upper affine envelope intersection.
  let envCap: number = 64;
  let lowSlope: Float64Array = new Float64Array(envCap);
  let lowConst: Float64Array = new Float64Array(envCap);
  let lowOrder: Int32Array = new Int32Array(envCap);
  let lowHullM: Float64Array = new Float64Array(envCap);
  let lowHullC: Float64Array = new Float64Array(envCap);
  let lowHullX: Float64Array = new Float64Array(envCap);
  let highSlope: Float64Array = new Float64Array(envCap);
  let highConst: Float64Array = new Float64Array(envCap);
  let highOrder: Int32Array = new Int32Array(envCap);
  let highHullM: Float64Array = new Float64Array(envCap);
  let highHullC: Float64Array = new Float64Array(envCap);
  let highHullX: Float64Array = new Float64Array(envCap);
  const ensureEnv = (needed: number): void => {
    if (needed <= envCap) return;
    while (envCap < needed) envCap *= 2;
    lowSlope = new Float64Array(envCap);
    lowConst = new Float64Array(envCap);
    lowOrder = new Int32Array(envCap);
    lowHullM = new Float64Array(envCap);
    lowHullC = new Float64Array(envCap);
    lowHullX = new Float64Array(envCap);
    highSlope = new Float64Array(envCap);
    highConst = new Float64Array(envCap);
    highOrder = new Int32Array(envCap);
    highHullM = new Float64Array(envCap);
    highHullC = new Float64Array(envCap);
    highHullX = new Float64Array(envCap);
  };

  for (let cell: number = count - 1; cell >= 0; --cell) {
    const bounds: readonly ITimingRow[] = cellRows(
      tracks,
      places[cell],
      places[cell + 1],
    );
    rows[cell] = bounds;
    const low: number = least[cell + 1]!;
    const high: number = most[cell + 1]!;
    let hasGain: boolean = false;
    let hasLoss: boolean = false;
    let widest: number = Infinity;
    for (let r: number = 0; r < bounds.length; ++r) {
      const { left, right, by } = bounds[r]!;
      // Division by a short cell width can overflow before the two terms are added.
      if (Math.abs(left) === Infinity || Math.abs(right) === Infinity)
        return refusePath({
          kind: "undecided",
          value: [places[cell], places[cell + 1]],
          expected: "A cell wide enough to bound its acceleration",
          reason: "The acceleration coefficients overflow between these two parameters.",
          fix: "Spread the keys over a wider parameter interval.",
        });
      if (by !== "speed") {
        if (right > 0) hasGain = true;
        else if (right < 0) hasLoss = true;
      }
      if (left > 0) {
        const bound: number = Math.max(1 - right * low, 1 - right * high) /
          left;
        if (bound < widest) widest = bound;
      }
    }
    const free: "gain" | "loss" | null = !hasGain
      ? "gain"
      : !hasLoss
        ? "loss"
        : null;
    if (free !== null)
      return refusePath({
        kind: "missing",
        value: places[cell],
        expected: "A greatest gain and a greatest loss of speed for something that moves at every place of the way",
        reason: `At parameter ${Number(places[cell].toPrecision(6))} nothing that moves has a greatest ${free} of speed, so the fastest pace would jump.`,
        fix: "State the greatest acceleration in the pace or in the rig, or state another pace.",
      });

    let minX: number = Infinity;
    let maxX: number = -Infinity;
    if (widest < Infinity && widest >= 0) {
      // O(M) outer-bound feasibility test at x = 0 and x = widest.
      let yLo0: number = low;
      let yHi0: number = high;
      let yLoW: number = low;
      let yHiW: number = high;
      let ok0: boolean = true;
      let okW: boolean = true;
      let xCap: number = widest;
      for (let r: number = 0; r < bounds.length; ++r) {
        const { left, right } = bounds[r]!;
        if (right > 0) {
          const h0: number = 1 / right;
          if (h0 < yHi0) yHi0 = h0;
          const hW: number = (1 - left * widest) / right;
          if (hW < yHiW) yHiW = hW;
        } else if (right < 0) {
          const l0: number = 1 / right;
          if (l0 > yLo0) yLo0 = l0;
          const lW: number = (1 - left * widest) / right;
          if (lW > yLoW) yLoW = lW;
        } else {
          if (left > 0) {
            const cap: number = 1 / left;
            if (cap < xCap) xCap = cap;
          }
          if (left * widest > 1) okW = false;
        }
      }
      if (yLo0 > yHi0) ok0 = false;
      if (yLoW > yHiW) okW = false;

      if (ok0 && okW && xCap >= widest) {
        minX = 0;
        maxX = widest;
      } else if (xCap <= 0) {
        if (ok0 && xCap >= 0) {
          minX = 0;
          maxX = 0;
        }
      } else {
        // O(M log M) affine envelope intersection: L(x) <= U(x) over x in [0, xCap].
        ensureEnv(bounds.length + 2);
        let lowCount: number = 1;
        let highCount: number = 1;
        lowSlope[0] = 0;
        lowConst[0] = low;
        lowOrder[0] = 0;
        highSlope[0] = 0;
        highConst[0] = high;
        highOrder[0] = 0;
        for (let r: number = 0; r < bounds.length; ++r) {
          const { left, right } = bounds[r]!;
          if (right < 0) {
            lowSlope[lowCount] = -left / right;
            lowConst[lowCount] = 1 / right;
            lowOrder[lowCount] = lowCount;
            ++lowCount;
          } else if (right > 0) {
            highSlope[highCount] = -left / right;
            highConst[highCount] = 1 / right;
            highOrder[highCount] = highCount;
            ++highCount;
          }
        }
        // Build upper envelope L(x) = max_i (m_i x + c_i): sort by slope ascending, keep largest c on ties.
        const lowIdx = lowOrder.subarray(0, lowCount);
        lowIdx.sort((i, j) => {
          const dm: number = lowSlope[i]! - lowSlope[j]!;
          return dm !== 0 ? dm : lowConst[j]! - lowConst[i]!;
        });
        let nL: number = 0;
        for (let k: number = 0; k < lowCount; ++k) {
          const idx: number = lowIdx[k]!;
          const m: number = lowSlope[idx]!;
          const c: number = lowConst[idx]!;
          if (nL > 0) {
            const prevM: number = lowHullM[nL - 1]!;
            if (prevM === m) continue;
          }
          while (nL >= 2) {
            const xPrev: number = lowHullX[nL - 2]!;
            const xCurr: number = (lowHullC[nL - 1]! - c) / (m - lowHullM[nL - 1]!);
            if (xCurr <= xPrev) --nL;
            else break;
          }
          if (nL > 0) {
            lowHullX[nL - 1] = (lowHullC[nL - 1]! - c) / (m - lowHullM[nL - 1]!);
          }
          lowHullM[nL] = m;
          lowHullC[nL] = c;
          ++nL;
        }
        // Build lower envelope U(x) = min_i (m_i x + c_i): sort by slope descending, keep smallest c on ties.
        const highIdx = highOrder.subarray(0, highCount);
        highIdx.sort((i, j) => {
          const dm: number = highSlope[j]! - highSlope[i]!;
          return dm !== 0 ? dm : highConst[i]! - highConst[j]!;
        });
        let nU: number = 0;
        for (let k: number = 0; k < highCount; ++k) {
          const idx: number = highIdx[k]!;
          const m: number = highSlope[idx]!;
          const c: number = highConst[idx]!;
          if (nU > 0) {
            const prevM: number = highHullM[nU - 1]!;
            if (prevM === m) continue;
          }
          while (nU >= 2) {
            const xPrev: number = highHullX[nU - 2]!;
            const xCurr: number = (highHullC[nU - 1]! - c) / (m - highHullM[nU - 1]!);
            if (xCurr <= xPrev) --nU;
            else break;
          }
          if (nU > 0) {
            highHullX[nU - 1] = (highHullC[nU - 1]! - c) / (m - highHullM[nU - 1]!);
          }
          highHullM[nU] = m;
          highHullC[nU] = c;
          ++nU;
        }
        // Two-pointer scan of L(x) <= U(x) over x in [0, xCap].
        let iL: number = 0;
        let iU: number = 0;
        while (iL + 1 < nL && lowHullX[iL]! <= 0) ++iL;
        while (iU + 1 < nU && highHullX[iU]! <= 0) ++iU;
        let x0: number = 0;
        while (x0 < xCap) {
          const nextL: number = iL + 1 < nL ? lowHullX[iL]! : Infinity;
          const nextU: number = iU + 1 < nU ? highHullX[iU]! : Infinity;
          const x1: number = Math.min(xCap, nextL, nextU);
          const mL: number = lowHullM[iL]!;
          const cL: number = lowHullC[iL]!;
          const mU: number = highHullM[iU]!;
          const cU: number = highHullC[iU]!;
          const d0: number = (mL * x0 + cL) - (mU * x0 + cU);
          const d1: number = (mL * x1 + cL) - (mU * x1 + cU);
          if (d0 <= 0 && d1 <= 0) {
            if (x0 < minX) minX = x0;
            if (x1 > maxX) maxX = x1;
          } else if (d0 <= 0 && d1 > 0) {
            const xr: number = x0 + (x1 - x0) * (-d0 / (d1 - d0));
            if (x0 < minX) minX = x0;
            if (xr > maxX) maxX = xr;
          } else if (d0 > 0 && d1 <= 0) {
            const xr: number = x0 + (x1 - x0) * (d0 / (d0 - d1));
            if (xr < minX) minX = xr;
            if (x1 > maxX) maxX = x1;
          }
          if (x1 >= xCap) break;
          if (iL + 1 < nL && lowHullX[iL]! <= x1) ++iL;
          if (iU + 1 < nU && highHullX[iU]! <= x1) ++iU;
          x0 = x1;
        }
      }
    }
    if (!(minX <= maxX))
      return refusePath({
        kind: "missed",
        value: end,
        expected: "A speed at the end that the limits allow after this way",
        reason: `No speed at parameter ${Number(places[cell].toPrecision(6))} leads to the speed at the end within all limits.`,
        fix: "State a lower speed at the end, a longer way or greater limits.",
      });
    least[cell] = minX;
    most[cell] = Math.max(minX, maxX * (1 - SHRINK));
  }
  const square: number = start * start;
  // The square of a speed differs by twice the share of the speed.
  if (
    square > most[0] * (1 +
    2 * DURATION_CLOSENESS) ||
    square < least[0] * (1 -
    2 * DURATION_CLOSENESS)
  )
    return refusePath({
      kind: "missed",
      value: start,
      expected: `A change of the parameter from ${Number(Math.sqrt(least[0]).toPrecision(6))} to ${Number(Math.sqrt(most[0]).toPrecision(6))} per second at the begin`,
      reason: `From the speed at the begin the limits cannot be kept on this way. The parameter changes by ${Number(start.toPrecision(6))} per second there.`,
      fix: "Begin with a speed in this range, or state greater limits.",
    });
  const begin: number = Math.min(most[0], Math.max(least[0], square));
  const fast: ITimingProfile = sweepForward(
    places,
    rows,
    least,
    most,
    begin,
    true,
  );
  // Rest-to-rest stretches have least[cell] === 0 everywhere and never mix with a slow profile.
  const slow: ITimingProfile | null = start === 0 && end === 0
    ? null
    : sweepForward(
        places,
        rows,
        least,
        most,
        begin,
        false,
      );
  const stands: number = fast.squares.findIndex(
    (rate: number, at: number): boolean => at < count && rate + fast.squares[at + 1] === 0,
  );
  if (stands >= 0)
    return refuseStill(`At parameter ${Number(places[stands].toPrecision(6))} a limit of 0 holds the way.`);
  return {
    success: true,
    value: profileRun(fast, slow, false, (profile: ITimingProfile) => {
      const value = profilePieces(profile);
      if (
        value.times.every((time, at) => at === 0 || time > value.times[at - 1])
      )
        return { success: true, value };
      return refusePath({
        kind: "undecided",
        value: [from, to],
        expected: "A positive time for every cell",
        reason: "Adjacent parameters of the way cannot be assigned distinct seconds at this pace.",
        fix: "Space the keys farther apart or ask for a slower pace.",
      });
    }, tolerance),
  };
}

/** Share by which the greatest squared rate of a place is taken lower, above rounding. */
const SHRINK = 1e-9;

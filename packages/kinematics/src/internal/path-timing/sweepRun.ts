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
  // Reusable ping-pong flat buffers for convex-polygon half-plane clipping across cells.
  let polyCap: number = 64;
  let curX: Float64Array = new Float64Array(polyCap);
  let curY: Float64Array = new Float64Array(polyCap);
  let nxtX: Float64Array = new Float64Array(polyCap);
  let nxtY: Float64Array = new Float64Array(polyCap);
  let overBuf: Float64Array = new Float64Array(polyCap);
  const ensurePoly = (needed: number): void => {
    if (needed <= polyCap) return;
    while (polyCap < needed) polyCap *= 2;
    const grow = (src: Float64Array): Float64Array => {
      const dst: Float64Array = new Float64Array(polyCap);
      dst.set(src);
      return dst;
    };
    curX = grow(curX);
    curY = grow(curY);
    nxtX = grow(nxtX);
    nxtY = grow(nxtY);
    overBuf = grow(overBuf);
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
    let polyLen: number = 0;
    if (widest < Infinity && widest >= 0) {
      polyLen = 4;
      curX[0] = 0;
      curY[0] = low;
      curX[1] = widest;
      curY[1] = low;
      curX[2] = widest;
      curY[2] = high;
      curX[3] = 0;
      curY[3] = high;
    }
    for (let r: number = 0; r < bounds.length && polyLen > 0; ++r) {
      ensurePoly(polyLen + 2);
      const { left, right } = bounds[r]!;
      let anyOver: boolean = false;
      for (let i: number = 0; i < polyLen; ++i) {
        const excess: number = left * curX[i]! + right * curY[i]! - 1;
        overBuf[i] = excess;
        if (excess > 0) anyOver = true;
      }
      if (!anyOver) continue;
      let nextLen: number = 0;
      for (let at: number = 0; at < polyLen; ++at) {
        const after: number = at + 1 === polyLen ? 0 : at + 1;
        const oAt: number = overBuf[at]!;
        const oAfter: number = overBuf[after]!;
        if (oAt <= 0) {
          nxtX[nextLen] = curX[at]!;
          nxtY[nextLen] = curY[at]!;
          ++nextLen;
        }
        if (oAt * oAfter < 0) {
          const share: number = oAt / (oAt - oAfter);
          nxtX[nextLen] = curX[at]! + share * (curX[after]! - curX[at]!);
          nxtY[nextLen] = curY[at]! + share * (curY[after]! - curY[at]!);
          ++nextLen;
        }
      }
      const swapX: Float64Array = curX;
      const swapY: Float64Array = curY;
      curX = nxtX;
      curY = nxtY;
      nxtX = swapX;
      nxtY = swapY;
      polyLen = nextLen;
    }
    if (polyLen === 0)
      return refusePath({
        kind: "missed",
        value: end,
        expected: "A speed at the end that the limits allow after this way",
        reason: `No speed at parameter ${Number(places[cell].toPrecision(6))} leads to the speed at the end within all limits.`,
        fix: "State a lower speed at the end, a longer way or greater limits.",
      });
    let minX: number = curX[0]!;
    let maxX: number = curX[0]!;
    for (let i: number = 1; i < polyLen; ++i) {
      const x: number = curX[i]!;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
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

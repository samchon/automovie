import type { IAutoMovieStagingResult } from "@automovie/interface";

import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRow } from "./ITimingRow";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { cellRows } from "./cellRows";
import { clipCell } from "./clipCell";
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
 * @reference TOPP-RA 8a2a9252, cpp/src/toppra/algorithm/toppra.cpp, and H. Pham, Q.-C. Pham, IEEE Transactions on Robotics 34(3), 2018, arXiv:1707.07239: controllable ranges backward and greedy steps forward. Departure: each range by clipping a polygon of the two squared rates of a cell.
 */
export function sweepRun(
  tracks: readonly ITimingTrack[],
  { from, to, start, end }: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  const places: readonly number[] = timingGrid(tracks, from, to);
  const count: number = places.length - 1;
  const rows: (readonly ITimingRow[])[] = new Array<readonly ITimingRow[]>(
    count,
  );
  const least: number[] = new Array<number>(count + 1);
  const most: number[] = new Array<number>(count + 1);
  least[count] = end ** 2;
  most[count] = end ** 2;
  for (let cell: number = count - 1; cell >= 0; --cell) {
    const bounds: readonly ITimingRow[] = cellRows(
      tracks,
      places[cell],
      places[cell + 1],
    );
    rows[cell] = bounds;
    const [low, high]: readonly number[] = [least[cell + 1], most[cell + 1]];
    const free: "gain" | "loss" | null =
      !bounds.some(({ right, by }: ITimingRow): boolean => right > 0 && by !== "speed")
        ? "gain"
        : !bounds.some(({ right, by }: ITimingRow): boolean => right < 0 && by !== "speed")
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
    // Each row alone bounds the first squared rate over the range of the last one.
    const widest: number = bounds.reduce(
      (width: number, { left, right }: ITimingRow): number =>
        left > 0
          ? Math.min(width, Math.max(1 - right * low, 1 - right * high) / left)
          : width,
      Infinity,
    );
    let corners: readonly (readonly [number, number])[] = widest < Infinity && widest >= 0
      ? [
          [0, low],
          [widest, low],
          [widest, high],
          [0, high],
        ]
      : [];
    for (const row of bounds) corners = clipCell(corners, row);
    if (corners.length === 0)
      return refusePath({
        kind: "missed",
        value: end,
        expected: "A speed at the end that the limits allow after this way",
        reason: `No speed at parameter ${Number(places[cell].toPrecision(6))} leads to the speed at the end within all limits.`,
        fix: "State a lower speed at the end, a longer way or greater limits.",
      });
    const firsts: number[] = corners.map(
      ([x]: readonly [number, number]): number => x,
    );
    least[cell] = Math.min(...firsts);
    most[cell] = Math.max(least[cell], Math.max(...firsts) * (1 - SHRINK));
  }
  const square: number = start ** 2;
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
  const slow: ITimingProfile = sweepForward(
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
    value: profileRun(fast, slow, false, (profile: ITimingProfile) => ({
      success: true,
      value: profilePieces(profile),
    })),
  };
}

/** Share by which the greatest squared rate of a place is taken lower, above rounding. */
const SHRINK = 1e-9;

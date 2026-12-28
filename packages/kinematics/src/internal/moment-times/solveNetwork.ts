import type { IMomentGiving } from "./IMomentGiving";
import type { IMomentNetwork } from "./IMomentNetwork";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import type { MomentAnswer } from "./MomentAnswer";
import { boundEdges } from "./boundEdges";
import { earliestMoments } from "./earliestMoments";
import { giveRows } from "./giveRows";
import { lateMoments } from "./lateMoments";
import { leastGiving } from "./leastGiving";
import { settleLayer } from "./settleLayer";

/**
 * Seconds for all moments of a network, from the bounds down to what may come early.
 *
 * First the least giving at which the bounds hold at all, then those that were left out,
 * missed by as little as can be, then the wishes in three layers, then every moment as early
 * as it may. Each step keeps what the one before it decided. A decided second comes back to
 * the last bit.
 *
 * @reference R. Dechter, I. Meiri, J. Pearl, "Temporal constraint networks", Artificial Intelligence 49, 1991, 61-95, read as Khatib et al. 2003 restate it: moments as vertices, bounds as edges, and an answer exactly when no ring asks for more than nothing.
 */
export function solveNetwork({
  rows,
  seconds,
  never,
  floor,
  early,
  proved,
  tolerance,
  slack,
}: IMomentNetwork): MomentAnswer {
  const start: IMomentState = {
    set: Int32Array.from(
      seconds,
      (second: number | null, moment: number): number =>
        second === null && moment > 0 ? moment : 0,
    ),
    shift: Float64Array.from(
      seconds,
      (second: number | null): number => second ?? 0,
    ),
    times: new Float64Array(seconds.length),
  };
  const all: readonly number[] = [...seconds.keys()].filter((
    moment: number,
  ): boolean =>
    moment > 0 && !never[moment] && !early.has(moment) && (seconds[moment] === null || !proved));
  const { giving, ring, fine }: IMomentGiving = leastGiving(
    boundEdges(rows, all, floor, start, true),
    start.times,
    slack,
  );
  if (!fine) return {
    type: "coarse",
    required: start.times.reduce((size, second) => Math.max(size, leastGiving.slackOf(second)), 0),
  };
  if (ring !== null && giving > tolerance)
    return { type: "ring", ring, split: false };

  const given: readonly IMomentRow[] = giveRows(rows, giving);
  const late: readonly number[] = lateMoments(given, start, never, floor);
  let state: IMomentState = start;
  for (const layer of [-1, 1, 2, 3, 4]) {
    const next: IMomentState | null = settleLayer(
      given.filter((row: IMomentRow): boolean => row.layer === layer),
      given,
      late,
      floor,
      state,
      slack,
    );
    if (next === null) return { type: "coarse" };
    state = next;
  }
  return {
    type: "found",
    seconds: earliestMoments(given, state, floor, slack),
    giving,
    settled: true,
  };
}

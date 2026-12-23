import type { IAutoMovieResolvedMoment, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { timesFinding } from "../path-timing/timesFinding";
import type { IMomentGiving } from "./IMomentGiving";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { boundEdges } from "./boundEdges";
import { classifyRows } from "./classifyRows";
import { earliestMoments } from "./earliestMoments";
import { hurriedRows } from "./hurriedRows";
import { lateMoments } from "./lateMoments";
import { leastGiving } from "./leastGiving";
import { neverMoments } from "./neverMoments";
import { openForms } from "./openForms";
import { ringFinding } from "./ringFinding";
import { saySeconds } from "./saySeconds";
import { settleLayer } from "./settleLayer";

/** Share of the tolerance that the slack of all edges on one way adds up to. */
const SLACK_SHARE = 1 / 1024;

/**
 * Seconds for all moments, from the bounds down to what may come early.
 *
 * First the least giving at which the bounds hold at all, then the wishes in three
 * layers, then every moment as early as it may. Each step keeps what the one before it
 * decided.
 *
 * @reference R. Dechter, I. Meiri, J. Pearl, "Temporal constraint networks", Artificial Intelligence 49, 1991, 61-95, read as Khatib et al. 2003 restate it: moments as vertices, bounds as edges, and an answer exactly when no ring asks for more than nothing.
 */
export function solveMoments(
  props: AutoMovieKinematicsMomentTimes.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> {
  const { moments, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const unsolved = openForms(props);
  if (unsolved.length > 0) return { success: false, value: null, errors: unsolved };

  const coarse = (): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes> => ({
    success: false,
    value: null,
    errors: [
      timesFinding("AutoMovieKinematicsMomentTimes.solve", {
        kind: "range",
        value: tolerance,
        expected: "A tolerance of time that the seconds of this staging can be told apart by",
        reason: `Seconds as large as those of this staging have a rounding too close to the tolerance of ${saySeconds(tolerance)}.`,
        fix: "State a greater tolerance of time, or divide the staging.",
      }),
    ],
  });
  const slack: number = (tolerance * SLACK_SHARE) / moments.length;
  const never: readonly boolean[] = neverMoments(props);
  const rows: readonly IMomentRow[] = classifyRows(props, never);
  const start: IMomentState = {
    set: Int32Array.from(moments, ({ second }: IAutoMovieResolvedMoment, index: number): number =>
      second === null && index > 0 ? index : 0),
    shift: Float64Array.from(moments, ({ second }: IAutoMovieResolvedMoment): number => second ?? 0),
    times: new Float64Array(moments.length),
  };
  const all: number[] = [...moments.keys()].filter((moment: number): boolean => moment > 0 && !never[moment]);
  const { giving, ring, fine }: IMomentGiving = leastGiving(
    boundEdges(rows, all, start, true),
    start.times,
    slack,
  );
  if (!fine) return coarse();
  if (ring !== null && giving > tolerance)
    return { success: false, value: null, errors: [ringFinding(props, ring)] };

  const given: readonly IMomentRow[] = rows.map((row: IMomentRow): IMomentRow =>
    row.own ? { ...row, least: row.least - giving, most: row.most + giving } : row);
  const late: readonly number[] = lateMoments(given, start.set, never);
  let state: IMomentState = start;
  for (const layer of [1, 2, 3]) {
    const next: IMomentState | null = settleLayer(
      given.filter((row: IMomentRow): boolean => row.layer === layer),
      given,
      late,
      state,
      slack,
    );
    if (next === null) return coarse();
    state = next;
  }
  const early: Float64Array = earliestMoments(given, state, slack);
  const seconds: Float64Array = early.map((second: number, moment: number): number =>
    never[moment] ? Number.NaN : second);
  return {
    success: true,
    value: {
      seconds,
      missed: rows
        .filter(({ layer }: IMomentRow): boolean => layer === 1)
        .map(({ duration, from, to, wish }: IMomentRow) => ({ duration, by: seconds[to] - seconds[from] - wish }))
        .filter(({ by }): boolean => Math.abs(by) > tolerance),
      hurried: hurriedRows(rows, seconds, tolerance),
    },
  };
}

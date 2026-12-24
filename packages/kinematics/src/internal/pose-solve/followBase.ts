import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { readState } from "./readState";
import { rowError } from "./rowError";
import { solveSteps } from "./solveSteps";
import { tryDirect } from "./tryDirect";

/** Greatest way of a place in one part as a part of the reach, and greatest turn in radians. */
const PART: number = 0.04;

const RADIAN: number = Math.PI / 180;

/**
 * Follow a far target from the pose where it starts, in parts.
 *
 * One long way can end in another one of several separate poses. So each equation first asks
 * only for a part of what it lacks, and each part starts at the answer of the part before. The
 * departure is counted from `near` in all of them, so the last part is the problem that was
 * asked. Bounded wishes and ranges stay as they are. A part may miss a wish, because only
 * the last one counts.
 *
 * All parts before the last share half of the rounds, and what they leave belongs to it.
 */
export function followBase(problem: IPoseProblem, start: IPoseState, limit: number): IAutoMovieStagingResult<ISolvedSteps> {
  const { bodies, statements, additions, ranks } = problem;
  const reach: number = bodies.reduce((least: number, body): number => Math.min(least, body.reach), Infinity);
  const lacks: Map<number, number[]> = new Map([...statements, ...additions].map((number: number): [number, number[]] => [number, []]));
  let parts: number = 1;
  for (const [rank, own] of start.rows.entries()) {
    const { phase } = ranks[rank]!;
    if (phase !== 1 && phase !== 2) continue;
    // Pairs of solids and common masses count in every part as they are.
    for (const row of own.filter((one: IPoseRow): boolean => one.statement >= 0 && one.pair < 0)) {
      const lack: number = row.lower === row.upper ? rowError(row) * row.tolerance : 0;
      lacks.get(row.statement)!.push(lack);
      parts = Math.max(parts, Math.ceil(Math.abs(row.unit === "deg" ? lack * RADIAN : lack / reach) / PART));
    }
  }

  const half: number = Math.floor(limit / 2);
  let state: IPoseState = start;
  let rounds: number = 0;
  for (let part: number = 1; part < parts && rounds < half; ++part) {
    const spared: ReadonlyMap<number, readonly number[]> = new Map(Array.from(lacks, ([number, own]) => [number, own.map((lack: number): number => (1 - part / parts) * lack)] as const));
    const here: IAutoMovieStagingResult<IPoseState> = readState(problem, state.pose, spared);
    if (!here.success) return here;
    const tried = tryDirect(problem, here.value, half - rounds, spared);
    if (!tried.success) return tried;
    rounds += tried.value.rounds;
    if (tried.value.state !== null) {
      ({ state } = tried.value);
      continue;
    }
    const left: number = half - rounds;
    if (left <= 0) break;
    const stepped = solveSteps(problem, here.value, left, spared);
    if (!stepped.success) return stepped;
    ({ state } = stepped.value);
    rounds += stepped.value.rounds;
  }

  const last: IAutoMovieStagingResult<IPoseState> = readState(problem, state.pose);
  if (!last.success) return last;
  // The way back to a near target is one matrix as well, but only from where the parts have led.
  if (parts > 1) {
    const tried = tryDirect(problem, last.value, limit - rounds);
    if (!tried.success) return tried;
    rounds += tried.value.rounds;
    if (tried.value.state !== null) return { success: true, value: { state: tried.value.state, rounds, settled: true, eased: true } };
  }
  const stepped = solveSteps(problem, last.value, limit - rounds);
  return stepped.success ? { success: true, value: { ...stepped.value, rounds: rounds + stepped.value.rounds } } : stepped;
}

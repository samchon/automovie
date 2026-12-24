import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { beginPose } from "./beginPose";
import { comparePoses } from "./comparePoses";
import { followBase } from "./followBase";
import { movePose } from "./movePose";
import { proveMisses } from "./proveMisses";
import { readState } from "./readState";
import { solveSteps } from "./solveSteps";
import { tryDirect } from "./tryDirect";

/**
 * Search the pose by the least work that finds it.
 *
 * One small matrix for each round serves as long as every wish can be met. Where it cannot,
 * the ranks decide, and from a stated pose the target is followed in parts. Only where nobody
 * has stated anything, nothing is guessed and no solids could be passed through, a miss
 * without a proof is tried once more from the middle of all ranges.
 */
export function searchPose(problem: IPoseProblem): IAutoMovieStagingResult<ISolvedSteps> {
  const { props, freedoms, bodies, ranks } = problem;
  const { rounds: limit, guess, solids, near } = props;
  const begun: IAutoMovieStagingResult<IPoseState> = readState(problem, beginPose(problem));
  if (!begun.success) return begun;
  if (freedoms.length === 0) return { success: true, value: { state: begun.value, rounds: 0, settled: true, eased: true } };

  const tried = tryDirect(problem, begun.value, limit);
  if (!tried.success) return tried;
  const { rounds: spent, state } = tried.value;
  if (state !== null) return { success: true, value: { state, rounds: spent, settled: true, eased: true } };

  const stated: boolean = freedoms.some(({ habit }) => !habit);
  const solved = stated ? followBase(problem, begun.value, limit - spent) : solveSteps(problem, begun.value, limit - spent);
  if (!solved.success) return solved;
  const first: ISolvedSteps = { ...solved.value, rounds: spent + solved.value.rounds };
  const misses: boolean = first.state.misses.some(({ most }, rank: number): boolean => most > 1 && (ranks[rank]!.phase === 1 || ranks[rank]!.phase === 2));
  if (stated || !misses || guess !== null || solids !== null || first.rounds >= limit) return { success: true, value: first };
  const proven = proveMisses(problem, first.state);
  if (!proven.success) return proven;
  if (proven.value.length > 0) return { success: true, value: first };

  const middle: Float64Array = Float64Array.from(freedoms, ({ body, coordinate, scale }): number => {
    if (coordinate < 0) return 0;
    const { body: number, rig } = bodies[body]!;
    const { least, most } = rig.coordinates[coordinate]!;
    // A range that is open on one side has no middle.
    if (least === -Infinity || most === Infinity) return 0;
    const { values }: IAutoMovieResolvedPose.IBody = near.bodies.find((one) => one.body === number)!;
    return ((least + most) / 2 - values[coordinate]!) / scale;
  });
  const other: IAutoMovieStagingResult<IPoseState> = readState(problem, movePose(problem, near, middle));
  if (!other.success) return other;
  const second = solveSteps(problem, other.value, limit - first.rounds);
  if (!second.success) return second;
  const best: ISolvedSteps = comparePoses(second.value.state, first.state, 0) ? second.value : first;
  return { success: true, value: { ...best, rounds: first.rounds + second.value.rounds } };
}

import type { IAutoMovieResolvedPose } from "@automovie/interface";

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
import { warmPose } from "./warmPose";

/**
 * Search the pose by the least work that finds it.
 *
 * One small matrix for each round serves as long as every wish can be met. Where it cannot,
 * the ranks decide, and from a stated pose the target is followed in parts. Only where nobody
 * has stated anything, nothing is guessed and no solids could be passed through, a miss
 * without a proof is tried once more from the middle of all ranges.
 */
export function searchPose(problem: IPoseProblem): ISolvedSteps {
  const { props, freedoms, bodies, ranks } = problem;
  const { rounds: limit, guess, solids, near } = props;
  let begun: IPoseState = readState(problem, beginPose(problem), undefined, true);
  if (freedoms.length === 0 || limit <= 0)
    return { state: begun, rounds: 0, settled: true, eased: true };

  // Try analytical softmin reach-ceiling + 2-link warm-start when starting cold on a far target.
  const wishes: number = ranks.filter(({ phase }) => phase <= 2).length;
  if (
    guess === null &&
    problem.joints.length === 0 &&
    begun.misses.slice(0, wishes).some(({ most }) => most > 1)
  ) {
    const candidate: IAutoMovieResolvedPose | null = warmPose(problem, begun.pose);
    if (candidate !== null) {
      const warmed: IPoseState = readState(problem, candidate, undefined, true);
      if (comparePoses(warmed, begun, solids === null ? wishes : 0))
        begun = warmed;
    }
  }

  const { rounds: spent, state } = tryDirect(problem, begun, limit);
  if (state !== null)
    return { state, rounds: spent, settled: true, eased: true };

  const stated: boolean = freedoms.some(({ habit }) => !habit);
  const solved: ISolvedSteps = stated
    ? followBase(problem, begun, limit - spent)
    : solveSteps(problem, begun, limit - spent);
  const first: ISolvedSteps = { ...solved, rounds: spent + solved.rounds };
  const misses: boolean = first.state.misses.some(
    ({ most }, rank: number): boolean => most > 1 && (ranks[rank]!.phase === 1 || ranks[rank]!.phase === 2),
  );
  if (
    stated ||
    !misses ||
    guess !== null ||
    solids !== null ||
    first.rounds >= limit
  )
    return first;
  if (proveMisses(problem, first.state).length > 0) return first;

  const middle: Float64Array = Float64Array.from(freedoms, (
    { body, coordinate, scale },
  ): number => {
    if (coordinate < 0) return 0;
    const { body: number, rig } = bodies[body]!;
    const { least, most } = rig.coordinates[coordinate]!;
    // A range that is open on one side has no middle.
    if (least === -Infinity || most === Infinity) return 0;
    const { values }: IAutoMovieResolvedPose.IBody = near.bodies.find((one) => one.body === number)!;
    return ((least + most) / 2 - values[coordinate]!) / scale;
  });
  const second: ISolvedSteps = solveSteps(
    problem,
    readState(problem, movePose(problem, near, middle), undefined, true),
    limit - first.rounds,
  );
  const best: ISolvedSteps = comparePoses(second.state, first.state, 0)
    ? second
    : first;
  return { ...best, rounds: first.rounds + second.rounds };
}

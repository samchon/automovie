import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { isWished } from "./isWished";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

/**
 * Whether a pose that is known already gives a part all that it asks of a place, within a share of the
 * tolerance of each. Nothing is searched. A pose on which something cannot be read does not meet it.
 *
 * @param props The question that a solve would get there.
 */
export function meetsPose(
  props: AutoMovieKinematicsPoseSolve.IProps,
  pose: IAutoMovieResolvedPose,
  share: number,
): boolean {
  const problem: IPoseProblem = stateProblem(props);
  const state: IPoseState = readState(problem, pose);
  return problem.findings.length === 0 && state.findings.length === 0 &&
    state.misses.every(({ most }, rank: number): boolean =>
      most <= share || (problem.ranks[rank]!.phase > 0 && !isWished(problem.ranks[rank]!)));
}

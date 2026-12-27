import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { answerWith } from "../staged-answers/answerWith";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISolvedSteps } from "./ISolvedSteps";
import { answerPose } from "./answerPose";
import { boundFlags } from "./boundFlags";
import { compareMisses } from "./compareMisses";
import { holdPose } from "./holdPose";
import { isWished } from "./isWished";
import { listLimits } from "./listLimits";
import { rateOfPose } from "./rateOfPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { turnNearer } from "./turnNearer";

/**
 * Solve one part at one moment: state it, search the pose, and read from the finished pose what
 * holds it, its rates and its answers. What was left out or assumed on the way is told beside
 * them.
 */
export function solvePose(
  props: AutoMovieKinematicsPoseSolve.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPoseSolve.ISolved, AutoMovieKinematicsPoseSolve.ISolved> {
  const problem: IPoseProblem = stateProblem(props);
  const searched: ISolvedSteps = searchPose(problem);
  const { rounds } = searched;
  const pose: IAutoMovieResolvedPose = turnNearer(problem, searched.state.pose);
  const turned: IPoseState = pose === searched.state.pose
    ? searched.state
    : readState(problem, pose, undefined, true);
  const state: IPoseState = compareMisses(turned.misses, searched.state.misses, 0) < 0 ? searched.state : turned;
  const eased: boolean = searched.eased && state === searched.state;

  const meets: boolean = state.misses.every(({ most }) => most <= 1);
  const rests: boolean = meets && eased;
  // The loads have a size only where every row is met and the pose is at rest; otherwise compute only the box-bound flags.
  const hold: IPoseHold = rests
    ? holdPose(problem, state)
    : {
        rows: [],
        pressed: new Int8Array(problem.freedoms.length),
        ...boundFlags(problem.freedoms, state.box),
      };

  const wishes: boolean = state.misses.every(
    ({ most }, rank: number): boolean => most <= 1 || (problem.ranks[rank]!.phase > 0 && !isWished(problem.ranks[rank]!)),
  );
  const stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"] = wishes
    ? "settled"
    : searched.stopped;
  const answers = answerPose(problem, state, searched.stopped);
  const rated = rateOfPose(problem, state, hold, rests);
  return answerWith(
    {
      pose: {
        bodies: rated.pose.bodies.filter(({ body }) =>
          problem.bodies.some((one) => one.body === body),
        ),
      },
      answers: [...answers, ...rated.answers],
      limits: listLimits(state, hold, answers),
      rounds,
      stopped,
      eased: eased && rated.settled,
      ...(rated.yields.length === 0 ? {} : { yields: Int32Array.from(rated.yields) }),
      ...(rated.freeRates === undefined ? {} : { freeRates: rated.freeRates }),
    },
    [...problem.findings, ...state.findings],
  );
}

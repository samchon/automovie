import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { answerWith } from "../staged-answers/answerWith";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { ISolvedSteps } from "./ISolvedSteps";
import { answerPose } from "./answerPose";
import { boundFlags } from "./boundFlags";
import { holdPose } from "./holdPose";
import { listLimits } from "./listLimits";
import { rateOfPose } from "./rateOfPose";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";

/**
 * Solve one part at one moment: state it, search the pose, and read from the finished pose what
 * holds it, its rates and its answers. What was left out or assumed on the way is told beside
 * them.
 */
export function solvePose(
  props: AutoMovieKinematicsPoseSolve.IProps,
  holdOf: typeof holdPose = holdPose,
): IAutoMovieStagingResult<AutoMovieKinematicsPoseSolve.ISolved, AutoMovieKinematicsPoseSolve.ISolved> {
  const problem: IPoseProblem = stateProblem(props);
  const searched: ISolvedSteps = searchPose(problem);
  const { eased, state, rounds, settled } = searched;

  const meets: boolean = state.misses.every(({ most }) => most <= 1);
  const rests: boolean = meets && eased;
  // The loads have a size only where every row is met and the pose is at rest; otherwise compute only the box-bound flags.
  const hold: IPoseHold = rests
    ? holdOf(problem, state)
    : {
        rows: [],
        pressed: new Int8Array(problem.freedoms.length),
        ...boundFlags(problem.freedoms, state.box),
      };

  const wishes: boolean = state.misses.every(
    ({ most }, rank: number): boolean => most <= 1 || problem.ranks[rank]!.phase > 2,
  );
  const stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"] = wishes || settled
    ? "settled"
    : "rounds";
  const answers = answerPose(problem, state, settled);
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
    },
    [...problem.findings, ...state.findings],
  );
}

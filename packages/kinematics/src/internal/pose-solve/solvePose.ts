import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { answerWith } from "../staged-answers/answerWith";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { ISolvedSteps } from "./ISolvedSteps";
import { answerPose } from "./answerPose";
import { firmOfPose } from "./firmOfPose";
import { holdPose } from "./holdPose";
import { listLimits } from "./listLimits";
import { rateOfPose } from "./rateOfPose";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";

/**
 * Solve one part at one moment: state it, search the pose, and read from the finished pose what
 * holds it, how firm it is, its rates and its answers. What was left out or assumed on the way is
 * told beside them.
 */
export function solvePose(
  props: AutoMovieKinematicsPoseSolve.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsPoseSolve.ISolved, AutoMovieKinematicsPoseSolve.ISolved> {
  const problem: IPoseProblem = stateProblem(props);
  const searched: ISolvedSteps = searchPose(problem);
  const { state, rounds, settled } = searched;

  const meets: boolean = state.misses.every(({ most }) => most <= 1);
  const held: IPoseHold = holdPose(problem, state);
  // The loads have a size only where every row is met.
  const hold: IPoseHold = meets
    ? held
    : { ...held, rows: [], pressed: new Int8Array(held.pressed.length) };
  const firm: number | null = meets ? firmOfPose(problem, state, hold) : null;
  const eased: boolean = searched.eased && !(firm !== null && firm < 0);

  const wishes: boolean = state.misses.every(
    ({ most }, rank: number): boolean => most <= 1 || problem.ranks[rank]!.phase > 2,
  );
  const stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"] = wishes || settled
    ? "settled"
    : "rounds";
  const answers = answerPose(problem, state, settled);
  const rated = rateOfPose(problem, state, hold, meets && eased, firm);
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
      firm,
    },
    [...problem.findings, ...state.findings],
  );
}

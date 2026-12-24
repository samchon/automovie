import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseHold } from "./IPoseHold";
import { answerPose } from "./answerPose";
import { firmOfPose } from "./firmOfPose";
import { holdPose } from "./holdPose";
import { listLimits } from "./listLimits";
import { rateOfPose } from "./rateOfPose";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";

/**
 * Solve one part at one moment: state it, search the pose, and read from the finished pose what
 * holds it, how firm it is, its rates and its answers.
 */
export function solvePose(props: AutoMovieKinematicsPoseSolve.IProps): IAutoMovieStagingResult<AutoMovieKinematicsPoseSolve.ISolved> {
  const stated = stateProblem(props);
  if (!stated.success) return stated;
  const { value: problem } = stated;
  const searched = searchPose(problem);
  if (!searched.success) return searched;
  const { state, rounds, settled } = searched.value;

  const meets: boolean = state.misses.every(({ most }) => most <= 1);
  const held: IPoseHold = holdPose(problem, state);
  // The loads have a size only where every row is met.
  const hold: IPoseHold = meets ? held : { ...held, rows: [], pressed: new Int8Array(held.pressed.length) };
  const firm = meets ? firmOfPose(problem, state, hold) : null;
  if (firm !== null && !firm.success) return firm;
  const eased: boolean = searched.value.eased && !(firm !== null && firm.value !== null && firm.value < 0);

  const wishes: boolean = state.misses.every(({ most }, rank: number): boolean => most <= 1 || problem.ranks[rank]!.phase > 2);
  const stopped: AutoMovieKinematicsPoseSolve.ISolved["stopped"] = wishes || settled ? "settled" : "rounds";
  const answers = answerPose(problem, state, settled);
  if (!answers.success) return answers;
  const rated = rateOfPose(problem, state, hold, meets && eased, firm?.value ?? null);
  if (!rated.success) return rated;
  return {
    success: true,
    value: {
      pose: { bodies: rated.value.pose.bodies.filter(({ body }) => problem.bodies.some((one) => one.body === body)) },
      answers: [...answers.value, ...rated.value.answers],
      limits: listLimits(state, hold, answers.value), rounds, stopped, eased: eased && rated.value.settled, firm: firm?.value ?? null,
    },
  };
}

import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import type { IAttitude } from "./IAttitude";
import { prepareAttitude } from "./prepareAttitude";
import { prepareReachBinding } from "./prepareReachBinding";

/**
 * Prepare a chain's reach with its tip held at an asked attitude.
 *
 * The result is the attitude's own, residual included; a miss is not
 * replaced by a free solve.
 */
export function chainPrepareReachAttitude(
  props: Pick<IAutoMovieMotionChain.IReach, "chain" | "point" | "solver">,
): (
  goal: AutoMovieCoreMotionChain.IReachGoal & { rotation: IAutoMovieQuaternion },
) => IAutoMovieMotionChain.IReachResult {
  const { held, reacher } = prepareReachBinding(props);
  const attitude: IAttitude = prepareAttitude(reacher, props.solver);
  return (goal) => attitude(goal, held(goal.base), goal.rotation);
}

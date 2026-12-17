import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import type { IAttitude } from "./IAttitude";
import type { IReachBinding } from "./IReachBinding";
import type { ISolve } from "./ISolve";
import { prepareAttitude } from "./prepareAttitude";
import { prepareReachBinding } from "./prepareReachBinding";
import { prepareReachSolve } from "./prepareReachSolve";

/**
 * Prepares the turning of a chain so a point fixed in its tip arrives at a
 * world target, and its tip takes an asked attitude when the point still
 * arrives with it; otherwise the free solve answers with the attitude's miss.
 */
export function chainPrepareReach(
  props: Pick<IAutoMovieMotionChain.IReach, "chain" | "point" | "solver">,
): (
  goal: AutoMovieCoreMotionChain.IReachGoal,
) => IAutoMovieMotionChain.IReachResult {
  const { held, reacher, tolerance }: IReachBinding = prepareReachBinding(
    props,
  );
  const solve: ISolve = prepareReachSolve(reacher, props.solver);
  const attitude: IAttitude = prepareAttitude(reacher, props.solver);
  return (
    goal: AutoMovieCoreMotionChain.IReachGoal,
  ): IAutoMovieMotionChain.IReachResult => {
    const start: IAutoMovieQuaternion[] = held(goal.base);
    if (goal.rotation === undefined) return solve(goal, start);
    const kept: IAutoMovieMotionChain.IReachResult = attitude(
      goal,
      start,
      goal.rotation,
    );
    if (kept.residual <= tolerance) return kept;
    // The free solve reports how far its tip lies from the refused attitude.
    const free: IAutoMovieMotionChain.IReachResult = solve(goal, start);
    return {
      ...free,
      turn: reacher.turn(goal, free.rotations, goal.rotation),
    };
  };
}

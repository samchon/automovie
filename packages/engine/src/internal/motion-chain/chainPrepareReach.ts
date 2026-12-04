import type { IAutoMovieMotionChain, IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineMotionChain } from "../../motion/AutoMovieEngineMotionChain";
import { admitChain } from "./admitChain";
import { admitBudget } from "./admitBudget";
import type { ILink } from "./ILink";
import { prepareLink } from "./prepareLink";
import { prepareHeld } from "./prepareHeld";
import type { ISegment } from "./ISegment";
import { prepareSegments } from "./prepareSegments";
import type { IReacher } from "./IReacher";
import { prepareReacher } from "./prepareReacher";
import type { ISolve } from "./ISolve";
import { prepareReachSolve } from "./prepareReachSolve";
import type { IAttitude } from "./IAttitude";
import { prepareAttitude } from "./prepareAttitude";

/**
 * Prepares the turning of a chain so a point fixed in its tip arrives at a
 * world target, and its tip takes an asked attitude when the point still
 * arrives with it.
 */
export function chainPrepareReach(
  props: Pick<IAutoMovieMotionChain.IReach, "chain" | "point" | "solver">,
): (goal: AutoMovieEngineMotionChain.IReachGoal) => IAutoMovieMotionChain.IReachResult {
  admitChain(props.chain);
  if (props.solver.type === "twoBone") {
    if (props.chain.length !== 2)
      throw new RangeError(
        `A two-bone reach needs exactly two links, not ${props.chain.length}`,
      );
  } else admitBudget(props.solver);
  const tolerance: number =
    props.solver.type === "twoBone"
      ? AutoMovieEngineMotionChain.REACH_TOLERANCE
      : props.solver.tolerance;
  const links: readonly ILink[] = props.chain.map(prepareLink);
  const held: (
    base: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieQuaternion[] = prepareHeld(links);
  const segments: readonly ISegment[] = prepareSegments(links, props.point);
  const reacher: IReacher = prepareReacher(links, segments);
  const solve: ISolve = prepareReachSolve(reacher, props.solver);
  const attitude: IAttitude = prepareAttitude(reacher, props.solver);
  return (goal: AutoMovieEngineMotionChain.IReachGoal): IAutoMovieMotionChain.IReachResult => {
    const start: IAutoMovieQuaternion[] = held(goal.base);
    if (goal.rotation === undefined) return solve(goal, start);
    const kept: IAutoMovieMotionChain.IReachResult = attitude(
      goal,
      start,
      goal.rotation,
    );
    if (kept.residual <= tolerance) return kept;
    const free: IAutoMovieMotionChain.IReachResult = solve(goal, start);
    return {
      ...free,
      turn: reacher.turn(goal, free.rotations, goal.rotation),
    };
  };
}

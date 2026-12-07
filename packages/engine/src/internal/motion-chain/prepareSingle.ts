import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISolve } from "./ISolve";
import { NONE } from "./NONE";
import { fromTo } from "./fromTo";

/**
 * Prepare one link turned so the point lies on the line from its origin to the
 * target, held within its limit.
 */
export function prepareSingle(reacher: IReacher): ISolve {
  const link: ILink = reacher.links[0]!;
  const hasLength: boolean = reacher.segments[0]!.length > NONE;
  return (
    goal: IGoal,
    start: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const rotations: IAutoMovieQuaternion[] = [...start];
    const placed: IAutoMovieRigidTransform = link.child(
      goal.parent,
      rotations[0]!,
    );
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.target,
      placed.position,
    );
    if (hasLength && AutoMovieEngineVector3.length(to) > NONE)
      rotations[0] = link.spun(
        goal.parent,
        rotations[0]!,
        fromTo(reacher.tipOffset(placed.rotation), to),
      );
    return reacher.unchanged(goal, rotations);
  };
}

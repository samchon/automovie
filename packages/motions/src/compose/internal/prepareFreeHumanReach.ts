import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanReachTrajectoryGoal } from "../../internal/reach-placement/IHumanReachTrajectoryGoal";
import { prepareHumanContactFreedom } from "../../internal/contact-freedom/prepareHumanContactFreedom";

/*
 * The goal's freedom as the planners read it at a second: a path resolved
 * into the cylinder it is then (`prepareHumanContactFreedom`), any other as
 * authored, none when the goal states none.
 */
export function prepareFreeHumanReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): (
  t: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
) => { freedom?: IAutoMovieMotionContactFreedom } {
  const read: ReturnType<typeof prepareHumanContactFreedom> =
    prepareHumanContactFreedom(context, props.goal.freedom);
  return (
    t: number,
    contact: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ): { freedom?: IAutoMovieMotionContactFreedom } => {
    const freedom: IAutoMovieMotionContactFreedom | undefined = read(
      t,
      contact,
      hand,
    );
    return freedom === undefined ? {} : { freedom };
  };
}

import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { motionHumanContactFreedom } from "./motionHumanContactFreedom";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";

/*
 * The goal's freedom as the planners read it at a second: a path resolved
 * into the cylinder it is then (`motionHumanContactFreedom`), any other as
 * authored, none when the goal states none.
 */
export function freeHumanReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
  seconds: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
): { freedom?: IAutoMovieMotionContactFreedom } {
  const freedom: IAutoMovieMotionContactFreedom | undefined =
    motionHumanContactFreedom(
      context,
      props.goal.freedom,
      seconds,
      contact,
      hand,
    );
  return freedom === undefined ? {} : { freedom };
}

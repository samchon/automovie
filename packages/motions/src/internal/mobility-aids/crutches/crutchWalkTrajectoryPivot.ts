import type {
  IAutoMovieMotionHumanCrutchWalk,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { crutchWalkTrajectoryTipAt } from "./crutchWalkTrajectoryTipAt";

/*
 * The point a crutch turns about at each station: the walk's entry station
 * (`origin`), or the crutch's own tip on the floor when the walk gives none.
 * Parameter start: The crutch's staged frame.
 * Parameter params: The walk.
 * Parameter localTip: The named tip in the crutch's frame, or its origin.
 * Returns: The pivot, world metres.
 */
export function crutchWalkTrajectoryPivot(
  start: IAutoMovieRigidTransform,
  params: IAutoMovieMotionHumanCrutchWalk,
  localTip?: IAutoMovieVector3,
): IAutoMovieVector3 {
  return params.origin ?? crutchWalkTrajectoryTipAt(start, localTip);
}

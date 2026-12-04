import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { placePoint } from "./placePoint";

/*
 * The named tip in a crutch's displayed frame, in world metres. The origin of
 * a tip-rooted crutch already names this point.
 */
export function crutchWalkTrajectoryTipAt(
  frame: IAutoMovieRigidTransform,
  localTip?: IAutoMovieVector3,
): IAutoMovieVector3 {
  return localTip === undefined
    ? frame.position
    : placePoint(frame, localTip);
}

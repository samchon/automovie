import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { rotationVectorLog } from "../../rotation/rotationVectorLog";

/**
 * Prepare the reading of a current articulation/root's rotation vector from one
 * inverse origin.
 */
export function prepareSpin(
  from: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    rotationVectorLog(multiply(rotation, from));
}

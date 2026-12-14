import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { samplePoseVelocityRotationVector } from "./samplePoseVelocityRotationVector";

/**
 * Prepare the reading of a current articulation/root's rotation vector from one
 * inverse origin.
 */
export function prepareSpin(
  from: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    samplePoseVelocityRotationVector(multiply(rotation, from));
}

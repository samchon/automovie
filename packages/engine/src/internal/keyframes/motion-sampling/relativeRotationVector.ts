import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse } from "../../rotation/quaternion/inverse";
import { multiply } from "../../rotation/quaternion/multiply";
import { samplePoseVelocityRotationVector } from "./samplePoseVelocityRotationVector";

/** The shorter rotation vector of `to · from⁻¹`, radians. */
export function relativeRotationVector(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return samplePoseVelocityRotationVector(multiply(to, inverse(from)));
}

import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { inverse } from "../../rotation/quaternion/inverse";
import { multiply } from "../../rotation/quaternion/multiply";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { subtract } from "../../vectors/vector3/subtract";

export function prepareRelativeTransform(
  parent: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const unturn: IAutoMovieQuaternion = inverse(parent.rotation);
  return (frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: rotateVector(unturn, subtract(frame.position, parent.position)),
    rotation: multiply(unturn, frame.rotation),
  });
}

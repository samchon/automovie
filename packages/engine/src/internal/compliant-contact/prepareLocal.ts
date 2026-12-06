import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse as inverseQuaternion } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

/*
 * A world point in a pose's frame.
 */
export function prepareLocal(
  pose: IAutoMovieRigidTransform,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = inverseQuaternion(
    pose.rotation,
  );
  const { position } = pose;
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(
      inverse,
      subtract(point, position),
    );
}

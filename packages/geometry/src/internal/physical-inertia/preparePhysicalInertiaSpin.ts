import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";

/**
 * Prepare a rigid part's intrinsic angular momentum reader
 * `L = (R diag(I) R^T) omega` about its centre of mass.
 *
 * The velocity is turned into the principal frame, multiplied there by the
 * moments and turned back, so no tensor is formed.
 *
 * @reference Goldstein, Poole & Safko, *Classical Mechanics* (3rd ed.), Ch. 5:
 *   rigid-body inertia tensor transformation and angular momentum
 */
export function preparePhysicalInertiaSpin(
  part: Pick<IAutoMovieCombinePhysicalMassProperties.IPart, "inertia">,
): (
  rotation: IAutoMovieQuaternion,
  velocity: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const { x: ix, y: iy, z: iz }: IAutoMovieVector3 = part.inertia;
  return (
    rotation: IAutoMovieQuaternion,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const own: IAutoMovieVector3 = rotateVector(inverse(rotation), velocity);
    return rotateVector(rotation, {
      x: ix * own.x,
      y: iy * own.y,
      z: iz * own.z,
    });
  };
}

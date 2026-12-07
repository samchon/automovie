import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";

export function prepareCompose(
  local: IAutoMovieRigidTransform,
): (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: add(
      base.position,
      rotateVector(base.rotation, local.position),
    ),
    rotation: multiply(base.rotation, local.rotation),
  });
}

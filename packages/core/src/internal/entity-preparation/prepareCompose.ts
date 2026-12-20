import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;

export function prepareCompose(
  local: IAutoMovieRigidTransform,
): (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: add(base.position, rotateVector(base.rotation, local.position)),
    rotation: multiply(base.rotation, local.rotation),
  });
}

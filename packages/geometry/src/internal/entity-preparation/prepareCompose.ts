import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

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

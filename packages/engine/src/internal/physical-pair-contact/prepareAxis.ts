import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IPhysicalShapeFrame,
} from "../physical-shape/frame/IPhysicalShapeFrame";
import { add } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

/*
 * A round shape's core as world segment ends: a sphere's centre twice, a
 * capsule's axis ends along its local Y.
 */
export function prepareAxis(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
): (
  at: IPhysicalShapeFrame,
) => [IAutoMovieVector3, IAutoMovieVector3] {
  if (shape.kind === "sphere") return (at) => [at.centre, at.centre];
  const end: IAutoMovieVector3 = { x: 0, y: shape.halfLength, z: 0 };
  return (at) => {
    const half: IAutoMovieVector3 = rotateVector(
      at.rotation,
      end,
    );
    return [
      subtract(at.centre, half),
      add(at.centre, half),
    ];
  };
}

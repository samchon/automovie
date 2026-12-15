import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { ITranslation } from "./ITranslation";

export function prepareTranslation(
  weights: IAutoMovieVector3 | undefined,
): ITranslation {
  const { x, y, z }: IAutoMovieVector3 = weights ?? { x: 1, y: 1, z: 1 };
  if (x === 1 && y === 1 && z === 1)
    return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) =>
      AutoMovieCoreVector3.subtract(target.position, point);
  if (x === y && y === z)
    return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) =>
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(target.position, point),
        x,
      );
  return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) => {
    const world: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      target.position,
      point,
    );
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(target.rotation),
      world,
    );
    return AutoMovieCoreQuaternion.rotateVector(target.rotation, {
      x: local.x * x,
      y: local.y * y,
      z: local.z * z,
    });
  };
}

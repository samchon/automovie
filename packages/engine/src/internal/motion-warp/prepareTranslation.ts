import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { ITranslation } from "./ITranslation";

export function prepareTranslation(
  weights: IAutoMovieVector3 | undefined,
): ITranslation {
  const { x, y, z }: IAutoMovieVector3 = weights ?? { x: 1, y: 1, z: 1 };
  if (x === 1 && y === 1 && z === 1)
    return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) =>
      AutoMovieEngineVector3.subtract(target.position, point);
  if (x === y && y === z)
    return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) =>
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(target.position, point),
        x,
      );
  return (point: IAutoMovieVector3, target: IAutoMovieRigidTransform) => {
    const world: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target.position,
      point,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(target.rotation),
      world,
    );
    return AutoMovieEngineQuaternion.rotateVector(target.rotation, {
      x: local.x * x,
      y: local.y * y,
      z: local.z * z,
    });
  };
}

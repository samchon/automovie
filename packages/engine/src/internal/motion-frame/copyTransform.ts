import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

export function copyTransform(
  transform: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.copy(transform.position),
    rotation: AutoMovieEngineQuaternion.copy(transform.rotation),
  };
}

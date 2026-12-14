import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";

export function copyTransform(
  transform: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieCoreVector3.copy(transform.position),
    rotation: AutoMovieCoreQuaternion.copy(transform.rotation),
  };
}

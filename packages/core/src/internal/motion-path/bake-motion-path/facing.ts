import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * The frame whose +Z is a unit tangent and whose +Y leans toward `up`.
 */
export function facing(
  tangent: IAutoMovieVector3,
  up: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const right: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.cross(up, tangent),
  );
  return AutoMovieCoreMath.quaternionFromBasis(
    right,
    AutoMovieCoreVector3.cross(tangent, right),
    tangent,
  );
}

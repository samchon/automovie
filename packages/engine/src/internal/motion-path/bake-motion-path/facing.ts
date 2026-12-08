import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * The frame whose +Z is a unit tangent and whose +Y leans toward `up`.
 */
export function facing(
  tangent: IAutoMovieVector3,
  up: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(up, tangent),
  );
  return AutoMovieEngineMath.quaternionFromBasis(
    right,
    AutoMovieEngineVector3.cross(tangent, right),
    tangent,
  );
}

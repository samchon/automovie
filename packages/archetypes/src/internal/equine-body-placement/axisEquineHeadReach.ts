import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../world-axes/UP";

/**
 * A bar's +Y axis.
 */
export function axisEquineHeadReach(
  rotation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(rotation, UP);
}

import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A bar's +Y axis.
 */
export function axisEquineHeadReach(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}

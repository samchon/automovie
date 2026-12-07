import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TRACKED_GEOMETRY_EPSILON } from "./TRACKED_GEOMETRY_EPSILON";

/**
 * The side a joint axis points to along the belt normal, the chassis X.
 *
 * @param rest The joint's rest frame in the chassis frame.
 * @param axis The joint's axis in its own frame.
 * @returns 1 or -1 for an axis along X, 0 for any other.
 */
export function readTrackedAxialSign(
  rest: IAutoMovieTransform,
  axis: IAutoMovieVector3,
): number {
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    axis,
  );
  return Math.hypot(normal.y, normal.z) <= TRACKED_GEOMETRY_EPSILON
    ? Math.sign(normal.x)
    : 0;
}

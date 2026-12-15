import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { FORWARD as SPATIAL_FRAME_FORWARD } from "./FORWARD";

/**
 * A rotation's heading, radians: the angle of its forward axis's plan
 * projection about `+Y` from `+Z` toward `+X`. A forward axis pointing
 * straight up or down has no plan projection and reads heading 0.
 */
export function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    SPATIAL_FRAME_FORWARD,
  );
  return Math.atan2(forward.x, forward.z);
}

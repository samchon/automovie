import type {
  IAutoMovieMotionWarp,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { UP } from "../vectors/vector3/UP";

/**
 * Bind a yaw to apply by weight about world +Y to a live rotation.
 */
export function warpPrepareRotate(
  warp: IAutoMovieMotionWarp.IDisplacement,
): (rotation: IAutoMovieQuaternion, weight: number) => IAutoMovieQuaternion {
  const yaw: number = warp.yaw;
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(UP);
  return (
    rotation: IAutoMovieQuaternion,
    weight: number,
  ): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(about(yaw * weight), rotation),
    );
}

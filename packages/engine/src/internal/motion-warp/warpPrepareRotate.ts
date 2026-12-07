import type {
  IAutoMovieMotionWarp,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { UP } from "../vectors/vector3/UP";

/**
 * Bind a yaw to apply by weight about world +Y to a live rotation.
 */
export function warpPrepareRotate(
  warp: IAutoMovieMotionWarp.IDisplacement,
): (rotation: IAutoMovieQuaternion, weight: number) => IAutoMovieQuaternion {
  const yaw: number = warp.yaw;
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  return (
    rotation: IAutoMovieQuaternion,
    weight: number,
  ): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(about(yaw * weight), rotation),
    );
}

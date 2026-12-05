import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * Prepare the twist of `prepareSplitSwingTwist` alone, for a reader that discards the swing (a
 * swing-twist range reads the swing from where the axis goes): the same
 * projection and renormalisation, or null where the projection vanishes and
 * `prepareSplitSwingTwist` returns the identity twist.
 * Parameter axis: The twist axis; need not be unit length.
 * Returns: A reader of the twist of a unit quaternion, or null where it is
 * undefined.
 */
export function prepareSwingTwistProjection(
  axis: IAutoMovieVector3,
): (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion | null {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion | null => {
    const along: number =
      rotation.x * unit.x + rotation.y * unit.y + rotation.z * unit.z;
    const length: number = Math.hypot(along, rotation.w);
    if (length < 1e-12) return null;
    return {
      x: (unit.x * along) / length,
      y: (unit.y * along) / length,
      z: (unit.z * along) / length,
      w: rotation.w / length,
    };
  };
}

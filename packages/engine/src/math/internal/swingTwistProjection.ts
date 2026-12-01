import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../AutoMovieEngineVector3";

/*
 * The twist of `splitSwingTwist` alone, for a reader that discards the swing (a
 * swing-twist range reads the swing from where the axis goes): the same
 * projection and renormalisation, or null where the projection vanishes and
 * `splitSwingTwist` returns the identity twist.
 * Parameter rotation: A unit quaternion.
 * Parameter axis: The twist axis; need not be unit length.
 * Returns: The twist, or null where it is undefined.
 */
export function swingTwistProjection(
  rotation: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
): IAutoMovieQuaternion | null {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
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
}

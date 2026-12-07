import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISwingTwistAngles } from "./ISwingTwistAngles";

/*
 * Prepare the swing and twist angles, degrees, of a rotation about a unit twist
 * axis: the twist is the rotation's projection onto the axis, the swing what
 * remains.
 */
export function prepareAdmitSwingTwist(
  axis: IAutoMovieVector3,
): (q: IAutoMovieQuaternion) => ISwingTwistAngles {
  return (q: IAutoMovieQuaternion): ISwingTwistAngles => {
    const along: number = q.x * axis.x + q.y * axis.y + q.z * axis.z;
    const norm: number = Math.hypot(along, q.w);
    if (norm === 0) return { swing: 180, twist: 0 };
    const tw: number = q.w / norm;
    const ta: number = along / norm;
    // The swing's scalar part is the scalar part of q · twist⁻¹.
    const swingW: number = q.w * tw + along * ta;
    let twist: number = (2 * Math.atan2(ta, tw) * 180) / Math.PI;
    if (twist > 180) twist -= 360;
    if (twist <= -180) twist += 360;
    return {
      swing: (2 * Math.acos(Math.min(1, Math.abs(swingW))) * 180) / Math.PI,
      twist,
    };
  };
}

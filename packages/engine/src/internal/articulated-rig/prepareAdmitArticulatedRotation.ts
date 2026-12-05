import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRotation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ArticulatedRotation } from "./ArticulatedRotation";

/**
 * A spherical joint's limit. Clinical: each box holds its axis (a null box
 * makes the axis immobile) and, when declared, the combined swing cap
 * 2·acos(cos(f/2)·cos(a/2)). Cone and swing-twist: the swing-twist
 * decomposition about the joint's twist axis (Dobrowolski 2015), the swing
 * angle within the cone or reach and the twist within its interval.
 */
export function prepareAdmitArticulatedRotation(
  bone: string,
  limit: IAutoMovieJointLimitRotation,
  axes: IAutoMovieJointAxes,
): (angles: ArticulatedRotation, turn: IAutoMovieQuaternion) => void {
  if (limit.type === "free") return (): void => {};
  if (limit.type === "clinical") {
    const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
    return (angles: ArticulatedRotation): void => {
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        const value: number = angles[axis] ?? 0;
        const allowed: IAutoMovieAngleRange | null = c[axis];
        if (
          allowed === null
            ? value !== 0
            : value < allowed.min || value > allowed.max
        )
          throw new RangeError(
            `Articulated ${bone}.${axis} violates its declared range`,
          );
      }
      if (c.swingDeg !== undefined && c.swingDeg !== null) {
        const half: number = Math.PI / 360;
        const swing: number =
          (2 *
            Math.acos(
              Math.min(
                1,
                Math.cos((angles.flexion ?? 0) * half) *
                  Math.cos((angles.abduction ?? 0) * half),
              ),
            ) *
            180) /
          Math.PI;
        if (swing > c.swingDeg)
          throw new RangeError(`Articulated ${bone} swings past its cap`);
      }
    };
  }
  const read: (q: IAutoMovieQuaternion) => ISwingTwistAngles =
    prepareAdmitSwingTwist(axes.twist);
  const reach: number =
    limit.type === "cone" ? limit.swing : (limit.limit.reach ?? 180);
  const interval: IAutoMovieAngleRange =
    limit.type === "cone" ? limit.twist : limit.limit.twist;
  return (_angles: ArticulatedRotation, turn: IAutoMovieQuaternion): void => {
    const { swing, twist }: ISwingTwistAngles = read(turn);
    if (swing > reach)
      throw new RangeError(`Articulated ${bone} swings past its limit`);
    if (twist < interval.min || twist > interval.max)
      throw new RangeError(`Articulated ${bone} twists past its limit`);
  };
}

/**
 * A rotation's swing and twist, degrees.
 */
interface ISwingTwistAngles {
  swing: number;
  twist: number;
}

/**
 * Prepare the swing and twist angles, degrees, of a rotation about a unit twist
 * axis: the twist is the rotation's projection onto the axis, the swing what
 * remains.
 */
function prepareAdmitSwingTwist(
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

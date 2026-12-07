import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { GIMBAL_COSINE_EPSILON } from "./GIMBAL_COSINE_EPSILON";
import type { IJointBasisHandedness } from "./IJointBasisHandedness";
import type { IJointRotationScore } from "./IJointRotationScore";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { jointColumnDot } from "./jointColumnDot";
import { prepareLiftJointAngles } from "./prepareLiftJointAngles";
import { readJointBasisHandedness } from "./readJointBasisHandedness";
import { rotateJointAxisInto } from "./rotateJointAxisInto";

/**
 * Prepare the clinical decomposition of a bone-local rotation with the ROM
 * overshoot its chart choice scored for the reading it returns.
 *
 * The closed-form Euler extraction reads the entries of `Mᵀ R M`, `M` the
 * basis matrix, in the basis's rotation order, and pins an outer angle where
 * the projected cosine falls to `GIMBAL_COSINE_EPSILON`.
 */
export function prepareScoreDecomposedJointRotation(
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
  domain: IAutoMovieJointRotationDomain | undefined,
): (q: IAutoMovieQuaternion) => IJointRotationScore {
  // Right-handedness of the basis: +1 when flex × abd = +twist. A left-handed
  // triple is made right-handed by extracting against −twist, then negating the
  // recovered twist (a rotation about −t by θ is one about t by −θ).
  const { handed, twistAxis }: IJointBasisHandedness =
    readJointBasisHandedness(basis);
  const lift: (rig: IAutoMovieResolvedJointAngles) => IJointRotationScore =
    prepareLiftJointAngles(basis, handed, frame, domain);
  return (q: IAutoMovieQuaternion): IJointRotationScore => {
    // The three rotated axes in nine cells.
    const columns: Float64Array = new Float64Array(9);
    rotateJointAxisInto(q, basis.flexion, columns, 0);
    rotateJointAxisInto(q, basis.abduction, columns, 3);
    rotateJointAxisInto(q, twistAxis, columns, 6);

    // Entries of R' = Mᵀ R M (M = [flex|abd|twist]): R'[i][j] = axisᵢ · (R axisⱼ).
    if (basis.rotationOrder === "flexion-abduction-twist") {
      // R = Rx(f)·Ry(a)·Rz(h*t) in the same right-handed basis.
      const m02: number = jointColumnDot(basis.flexion, columns, 6);
      const m12: number = jointColumnDot(basis.abduction, columns, 6);
      const m22: number = jointColumnDot(twistAxis, columns, 6);
      const cosine: number = Math.hypot(m12, m22);
      return lift(
        cosine <= GIMBAL_COSINE_EPSILON
          ? {
              // With the last angle pinned, the rotated abduction axis gives flexion.
              flexion:
                Math.atan2(
                  jointColumnDot(twistAxis, columns, 3),
                  jointColumnDot(basis.abduction, columns, 3),
                ) * RAD2DEG,
              abduction: m02 > 0 ? 90 : -90,
              twist: 0,
            }
          : {
              flexion: Math.atan2(-m12, m22) * RAD2DEG,
              abduction: Math.atan2(m02, cosine) * RAD2DEG,
              twist:
                handed *
                Math.atan2(
                  -jointColumnDot(basis.flexion, columns, 3),
                  jointColumnDot(basis.flexion, columns, 0),
                ) *
                RAD2DEG,
            },
      );
    }
    if (basis.twistPlacement === "distal") {
      // R = Ry(a)·Rx(f)·Rz(t): R12 = −sin f, R02 = sin a cos f, R22 = cos a cos f,
      // R10 = cos f sin t, R11 = cos f cos t (row i: basis axis i, column j:
      // basis axis j rotated)
      const r12: number = jointColumnDot(basis.abduction, columns, 6);
      const r10: number = jointColumnDot(basis.abduction, columns, 0);
      const r11: number = jointColumnDot(basis.abduction, columns, 3);
      const cosine: number = Math.hypot(r10, r11);
      if (cosine <= GIMBAL_COSINE_EPSILON) {
        // with abduction pinned to 0, R = Rx(±90°)·Rz(t): R00 = cos t, R01 = −sin t
        const r00: number = jointColumnDot(basis.flexion, columns, 0);
        const r01: number = jointColumnDot(basis.flexion, columns, 3);
        return lift({
          flexion: r12 < 0 ? 90 : -90,
          abduction: 0,
          twist: handed * Math.atan2(-r01, r00) * RAD2DEG,
        });
      }
      return lift({
        flexion: Math.atan2(-r12, cosine) * RAD2DEG,
        abduction:
          Math.atan2(
            jointColumnDot(basis.flexion, columns, 6),
            jointColumnDot(twistAxis, columns, 6),
          ) * RAD2DEG,
        twist: handed * Math.atan2(r10, r11) * RAD2DEG,
      });
    }

    const m00: number = jointColumnDot(basis.flexion, columns, 0);
    const m10: number = jointColumnDot(basis.abduction, columns, 0);
    const m20: number = jointColumnDot(twistAxis, columns, 0);
    const m21: number = jointColumnDot(twistAxis, columns, 3);
    const m22: number = jointColumnDot(twistAxis, columns, 6);

    const cosine: number = Math.hypot(m00, m10);
    if (cosine <= GIMBAL_COSINE_EPSILON) {
      // Gimbal: abduction = ±90°, flexion folds into twist. Pin flexion = 0.
      const m01: number = jointColumnDot(basis.flexion, columns, 3);
      const m11: number = jointColumnDot(basis.abduction, columns, 3);
      // Both gimbals leave only (twist ± flexion) determined; with flexion pinned
      // to 0, twist = −atan2(R'[0][1], R'[1][1]) reconstructs the rotation.
      const abduction: number = m20 < 0 ? 90 : -90;
      const twist: number = -Math.atan2(m01, m11) * RAD2DEG;
      return lift({ flexion: 0, abduction, twist: handed * twist });
    }

    return lift({
      flexion: Math.atan2(m21, m22) * RAD2DEG,
      abduction: Math.atan2(-m20, cosine) * RAD2DEG,
      twist: handed * Math.atan2(m10, m00) * RAD2DEG,
    });
  };
}

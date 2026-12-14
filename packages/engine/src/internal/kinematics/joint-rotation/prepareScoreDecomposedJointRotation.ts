import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { GIMBAL_COSINE_EPSILON } from "./GIMBAL_COSINE_EPSILON";
import type { IJointBasisHandedness } from "./IJointBasisHandedness";
import type { IJointRotationScore } from "./IJointRotationScore";
import { prepareLiftJointAngles } from "./prepareLiftJointAngles";
import { readJointBasisHandedness } from "./readJointBasisHandedness";

/**
 * Prepare the clinical decomposition of a bone-local rotation with the ROM
 * overshoot its chart choice scored for the reading it returns.
 *
 * The closed-form Euler extraction reads the entries of `Mᵀ R M`, `M` the
 * basis matrix, in the basis's rotation order, and pins an outer angle where
 * the projected cosine falls to `GIMBAL_COSINE_EPSILON`. Basis components and
 * rotation order are bound at preparation and evaluated in stack scalars with
 * zero heap allocations, following gl-matrix scalar quaternion rotation
 * (`toji/gl-matrix`, MIT).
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
  const fx: number = basis.flexion.x;
  const fy: number = basis.flexion.y;
  const fz: number = basis.flexion.z;
  const ax: number = basis.abduction.x;
  const ay: number = basis.abduction.y;
  const az: number = basis.abduction.z;
  const tx: number = twistAxis.x;
  const ty: number = twistAxis.y;
  const tz: number = twistAxis.z;

  if (basis.rotationOrder === "flexion-abduction-twist") {
    return (q: IAutoMovieQuaternion): IJointRotationScore => {
      const qx: number = q.x;
      const qy: number = q.y;
      const qz: number = q.z;
      const qw: number = q.w;
      // Column 2: R * twistAxis.
      const t2x: number = 2 * (qy * tz - qz * ty);
      const t2y: number = 2 * (qz * tx - qx * tz);
      const t2z: number = 2 * (qx * ty - qy * tx);
      const c2x: number = tx + qw * t2x + (qy * t2z - qz * t2y);
      const c2y: number = ty + qw * t2y + (qz * t2x - qx * t2z);
      const c2z: number = tz + qw * t2z + (qx * t2y - qy * t2x);
      // Column 1: R * abduction.
      const t1x: number = 2 * (qy * az - qz * ay);
      const t1y: number = 2 * (qz * ax - qx * az);
      const t1z: number = 2 * (qx * ay - qy * ax);
      const c1x: number = ax + qw * t1x + (qy * t1z - qz * t1y);
      const c1y: number = ay + qw * t1y + (qz * t1x - qx * t1z);
      const c1z: number = az + qw * t1z + (qx * t1y - qy * t1x);

      // R = Rx(f)·Ry(a)·Rz(h*t) in the same right-handed basis.
      const m02: number = fx * c2x + fy * c2y + fz * c2z;
      const m12: number = ax * c2x + ay * c2y + az * c2z;
      const m22: number = tx * c2x + ty * c2y + tz * c2z;
      const cosSq: number = m12 * m12 + m22 * m22;
      const cosine: number =
        cosSq > 1e-300 && cosSq < 1e300
          ? Math.sqrt(cosSq)
          : cosSq === 0
            ? 0
            : Math.hypot(m12, m22);
      if (cosine <= GIMBAL_COSINE_EPSILON) {
        return lift({
          // With the last angle pinned, the rotated abduction axis gives flexion.
          flexion:
            Math.atan2(
              tx * c1x + ty * c1y + tz * c1z,
              ax * c1x + ay * c1y + az * c1z,
            ) * RAD2DEG,
          abduction: m02 > 0 ? 90 : -90,
          twist: 0,
        });
      }
      // Column 0: R * flexion (needed only outside gimbal).
      const t0x: number = 2 * (qy * fz - qz * fy);
      const t0y: number = 2 * (qz * fx - qx * fz);
      const t0z: number = 2 * (qx * fy - qy * fx);
      const c0x: number = fx + qw * t0x + (qy * t0z - qz * t0y);
      const c0y: number = fy + qw * t0y + (qz * t0x - qx * t0z);
      const c0z: number = fz + qw * t0z + (qx * t0y - qy * t0x);
      return lift({
        flexion: Math.atan2(-m12, m22) * RAD2DEG,
        abduction: Math.atan2(m02, cosine) * RAD2DEG,
        twist:
          handed *
          Math.atan2(
            -(fx * c1x + fy * c1y + fz * c1z),
            fx * c0x + fy * c0y + fz * c0z,
          ) *
          RAD2DEG,
      });
    };
  }

  if (basis.twistPlacement === "distal") {
    return (q: IAutoMovieQuaternion): IJointRotationScore => {
      const qx: number = q.x;
      const qy: number = q.y;
      const qz: number = q.z;
      const qw: number = q.w;
      // Column 0: R * flexion.
      const t0x: number = 2 * (qy * fz - qz * fy);
      const t0y: number = 2 * (qz * fx - qx * fz);
      const t0z: number = 2 * (qx * fy - qy * fx);
      const c0x: number = fx + qw * t0x + (qy * t0z - qz * t0y);
      const c0y: number = fy + qw * t0y + (qz * t0x - qx * t0z);
      const c0z: number = fz + qw * t0z + (qx * t0y - qy * t0x);
      // Column 1: R * abduction.
      const t1x: number = 2 * (qy * az - qz * ay);
      const t1y: number = 2 * (qz * ax - qx * az);
      const t1z: number = 2 * (qx * ay - qy * ax);
      const c1x: number = ax + qw * t1x + (qy * t1z - qz * t1y);
      const c1y: number = ay + qw * t1y + (qz * t1x - qx * t1z);
      const c1z: number = az + qw * t1z + (qx * t1y - qy * t1x);
      // Column 2: R * twistAxis.
      const t2x: number = 2 * (qy * tz - qz * ty);
      const t2y: number = 2 * (qz * tx - qx * tz);
      const t2z: number = 2 * (qx * ty - qy * tx);
      const c2x: number = tx + qw * t2x + (qy * t2z - qz * t2y);
      const c2y: number = ty + qw * t2y + (qz * t2x - qx * t2z);
      const c2z: number = tz + qw * t2z + (qx * t2y - qy * t2x);

      // R = Ry(a)·Rx(f)·Rz(t): R12 = −sin f, R02 = sin a cos f, R22 = cos a cos f,
      // R10 = cos f sin t, R11 = cos f cos t.
      const r12: number = ax * c2x + ay * c2y + az * c2z;
      const r10: number = ax * c0x + ay * c0y + az * c0z;
      const r11: number = ax * c1x + ay * c1y + az * c1z;
      const cosSq: number = r10 * r10 + r11 * r11;
      const cosine: number =
        cosSq > 1e-300 && cosSq < 1e300
          ? Math.sqrt(cosSq)
          : cosSq === 0
            ? 0
            : Math.hypot(r10, r11);
      if (cosine <= GIMBAL_COSINE_EPSILON) {
        const r00: number = fx * c0x + fy * c0y + fz * c0z;
        const r01: number = fx * c1x + fy * c1y + fz * c1z;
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
            fx * c2x + fy * c2y + fz * c2z,
            tx * c2x + ty * c2y + tz * c2z,
          ) * RAD2DEG,
        twist: handed * Math.atan2(r10, r11) * RAD2DEG,
      });
    };
  }

  return (q: IAutoMovieQuaternion): IJointRotationScore => {
    const qx: number = q.x;
    const qy: number = q.y;
    const qz: number = q.z;
    const qw: number = q.w;
    // Column 0: R * flexion.
    const t0x: number = 2 * (qy * fz - qz * fy);
    const t0y: number = 2 * (qz * fx - qx * fz);
    const t0z: number = 2 * (qx * fy - qy * fx);
    const c0x: number = fx + qw * t0x + (qy * t0z - qz * t0y);
    const c0y: number = fy + qw * t0y + (qz * t0x - qx * t0z);
    const c0z: number = fz + qw * t0z + (qx * t0y - qy * t0x);
    // Column 1: R * abduction.
    const t1x: number = 2 * (qy * az - qz * ay);
    const t1y: number = 2 * (qz * ax - qx * az);
    const t1z: number = 2 * (qx * ay - qy * ax);
    const c1x: number = ax + qw * t1x + (qy * t1z - qz * t1y);
    const c1y: number = ay + qw * t1y + (qz * t1x - qx * t1z);
    const c1z: number = az + qw * t1z + (qx * t1y - qy * t1x);

    const m00: number = fx * c0x + fy * c0y + fz * c0z;
    const m10: number = ax * c0x + ay * c0y + az * c0z;
    const m20: number = tx * c0x + ty * c0y + tz * c0z;

    const cosSq: number = m00 * m00 + m10 * m10;
    const cosine: number =
      cosSq > 1e-300 && cosSq < 1e300
        ? Math.sqrt(cosSq)
        : cosSq === 0
          ? 0
          : Math.hypot(m00, m10);
    if (cosine <= GIMBAL_COSINE_EPSILON) {
      // Gimbal: abduction = ±90°, flexion folds into twist. Pin flexion = 0.
      const m01: number = fx * c1x + fy * c1y + fz * c1z;
      const m11: number = ax * c1x + ay * c1y + az * c1z;
      const abduction: number = m20 < 0 ? 90 : -90;
      const twist: number = -Math.atan2(m01, m11) * RAD2DEG;
      return lift({ flexion: 0, abduction, twist: handed * twist });
    }

    // Column 2: R * twistAxis (needed only outside gimbal).
    const t2x: number = 2 * (qy * tz - qz * ty);
    const t2y: number = 2 * (qz * tx - qx * tz);
    const t2z: number = 2 * (qx * ty - qy * tx);
    const c2x: number = tx + qw * t2x + (qy * t2z - qz * t2y);
    const c2y: number = ty + qw * t2y + (qz * t2x - qx * t2z);
    const c2z: number = tz + qw * t2z + (qx * t2y - qy * t2x);
    const m21: number = tx * c1x + ty * c1y + tz * c1z;
    const m22: number = tx * c2x + ty * c2y + tz * c2z;

    return lift({
      flexion: Math.atan2(m21, m22) * RAD2DEG,
      abduction: Math.atan2(-m20, cosine) * RAD2DEG,
      twist: handed * Math.atan2(m10, m00) * RAD2DEG,
    });
  };
}

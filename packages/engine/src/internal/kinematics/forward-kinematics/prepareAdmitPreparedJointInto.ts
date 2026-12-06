import type {
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { quaternionNormalizationDivisor } from "../../rotation/quaternionNormalizationDivisor";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/**
 * Convert clinical joint angles in a prepared basis and frame directly into
 * four contiguous scalars in a flat articulation buffer with zero heap
 * allocations.
 *
 * Pre-normalizes each clinical axis once at preparation and writes the
 * Hamilton product of the three axis factors in basis order straight to the
 * output slice, following ozz-animation's flat-buffer local transform stage
 * (`guillaumeblanc/ozz-animation@744eb9d`, MIT,
 * `src/animation/runtime/local_to_model_job.cc`) and gl-matrix's out-parameter
 * scalar quaternion composition (`toji/gl-matrix`, MIT, `src/quat.js`).
 */
export function prepareAdmitPreparedJointInto(
  convention: IPreparedJointConvention,
): (
  rows: Float64Array,
  at: number,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => void {
  const basis: IAutoMovieJointAxes = convention.basis;
  const fFrame: IAutoMovieAxisFrame | undefined = convention.frame?.flexion;
  const aFrame: IAutoMovieAxisFrame | undefined = convention.frame?.abduction;
  const tFrame: IAutoMovieAxisFrame | undefined = convention.frame?.twist;
  const hasFFrame: boolean = fFrame !== undefined;
  const fNeutral: number = hasFFrame ? fFrame!.neutral : 0;
  const fSign: number = hasFFrame ? fFrame!.sign : 1;
  const hasAFrame: boolean = aFrame !== undefined;
  const aNeutral: number = hasAFrame ? aFrame!.neutral : 0;
  const aSign: number = hasAFrame ? aFrame!.sign : 1;
  const hasTFrame: boolean = tFrame !== undefined;
  const tNeutral: number = hasTFrame ? tFrame!.neutral : 0;
  const tSign: number = hasTFrame ? tFrame!.sign : 1;

  // Map the three basis axes into composition order: q1 * (q2 * q3).
  // 0: flexion-abduction-twist; 1: abduction-flexion-twist distal; 2: proximal.
  const order: 0 | 1 | 2 =
    basis.rotationOrder === "flexion-abduction-twist"
      ? 0
      : basis.twistPlacement === "distal"
        ? 1
        : 2;
  const axis1: IAutoMovieVector3 =
    order === 0
      ? basis.flexion
      : order === 1
        ? basis.abduction
        : basis.twist;
  const axis2: IAutoMovieVector3 = order === 1 ? basis.flexion : basis.abduction;
  const axis3: IAutoMovieVector3 = order === 2 ? basis.flexion : basis.twist;

  const div1: number = quaternionNormalizationDivisor(axis1.x, axis1.y, axis1.z);
  const d1x: number = axis1.x / div1;
  const d1y: number = axis1.y / div1;
  const d1z: number = axis1.z / div1;
  const len1: number = Math.sqrt(d1x * d1x + d1y * d1y + d1z * d1z);
  const a1: boolean = len1 !== 0;
  const u1x: number = a1 ? d1x / len1 : 0;
  const u1y: number = a1 ? d1y / len1 : 0;
  const u1z: number = a1 ? d1z / len1 : 0;

  const div2: number = quaternionNormalizationDivisor(axis2.x, axis2.y, axis2.z);
  const d2x: number = axis2.x / div2;
  const d2y: number = axis2.y / div2;
  const d2z: number = axis2.z / div2;
  const len2: number = Math.sqrt(d2x * d2x + d2y * d2y + d2z * d2z);
  const a2: boolean = len2 !== 0;
  const u2x: number = a2 ? d2x / len2 : 0;
  const u2y: number = a2 ? d2y / len2 : 0;
  const u2z: number = a2 ? d2z / len2 : 0;

  const div3: number = quaternionNormalizationDivisor(axis3.x, axis3.y, axis3.z);
  const d3x: number = axis3.x / div3;
  const d3y: number = axis3.y / div3;
  const d3z: number = axis3.z / div3;
  const len3: number = Math.sqrt(d3x * d3x + d3y * d3y + d3z * d3z);
  const a3: boolean = len3 !== 0;
  const u3x: number = a3 ? d3x / len3 : 0;
  const u3y: number = a3 ? d3y / len3 : 0;
  const u3z: number = a3 ? d3z / len3 : 0;

  const halfDegToRad: number = DEG2RAD * 0.5;

  return (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): void => {
    if (at < 0) return;
    const rF: number =
      flexion === null
        ? 0
        : hasFFrame
          ? (flexion - fNeutral) / fSign
          : flexion;
    const rA: number =
      abduction === null
        ? 0
        : hasAFrame
          ? (abduction - aNeutral) / aSign
          : abduction;
    const rT: number =
      twist === null ? 0 : hasTFrame ? (twist - tNeutral) / tSign : twist;

    const deg1: number = order === 0 ? rF : order === 1 ? rA : rT;
    const deg2: number = order === 1 ? rF : rA;
    const deg3: number = order === 2 ? rF : rT;

    const nz1: boolean = a1 && deg1 !== 0;
    const nz2: boolean = a2 && deg2 !== 0;
    const nz3: boolean = a3 && deg3 !== 0;

    if (!nz1 && !nz2 && !nz3) {
      rows[at] = 0;
      rows[at + 1] = 0;
      rows[at + 2] = 0;
      rows[at + 3] = 1;
      return;
    }

    let q1x: number = 0;
    let q1y: number = 0;
    let q1z: number = 0;
    let q1w: number = 1;
    if (nz1) {
      const h1: number = deg1 * halfDegToRad;
      const s1: number = Math.sin(h1);
      q1x = u1x * s1;
      q1y = u1y * s1;
      q1z = u1z * s1;
      q1w = Math.cos(h1);
      if (!nz2 && !nz3) {
        rows[at] = q1x;
        rows[at + 1] = q1y;
        rows[at + 2] = q1z;
        rows[at + 3] = q1w;
        return;
      }
    }

    let bx: number = 0;
    let by: number = 0;
    let bz: number = 0;
    let bw: number = 1;
    if (nz2 && nz3) {
      const h2: number = deg2 * halfDegToRad;
      const s2: number = Math.sin(h2);
      const q2x: number = u2x * s2;
      const q2y: number = u2y * s2;
      const q2z: number = u2z * s2;
      const q2w: number = Math.cos(h2);

      const h3: number = deg3 * halfDegToRad;
      const s3: number = Math.sin(h3);
      const q3x: number = u3x * s3;
      const q3y: number = u3y * s3;
      const q3z: number = u3z * s3;
      const q3w: number = Math.cos(h3);

      bx = q2w * q3x + q2x * q3w + q2y * q3z - q2z * q3y;
      by = q2w * q3y - q2x * q3z + q2y * q3w + q2z * q3x;
      bz = q2w * q3z + q2x * q3y - q2y * q3x + q2z * q3w;
      bw = q2w * q3w - q2x * q3x - q2y * q3y - q2z * q3z;
    } else if (nz2) {
      const h2: number = deg2 * halfDegToRad;
      const s2: number = Math.sin(h2);
      bx = u2x * s2;
      by = u2y * s2;
      bz = u2z * s2;
      bw = Math.cos(h2);
    } else if (nz3) {
      const h3: number = deg3 * halfDegToRad;
      const s3: number = Math.sin(h3);
      bx = u3x * s3;
      by = u3y * s3;
      bz = u3z * s3;
      bw = Math.cos(h3);
    }

    if (!nz1) {
      rows[at] = bx;
      rows[at + 1] = by;
      rows[at + 2] = bz;
      rows[at + 3] = bw;
      return;
    }

    rows[at] = q1w * bx + q1x * bw + q1y * bz - q1z * by;
    rows[at + 1] = q1w * by - q1x * bz + q1y * bw + q1z * bx;
    rows[at + 2] = q1w * bz + q1x * by - q1y * bx + q1z * bw;
    rows[at + 3] = q1w * bw - q1x * bx - q1y * by - q1z * bz;
  };
}

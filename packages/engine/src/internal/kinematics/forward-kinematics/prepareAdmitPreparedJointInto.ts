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
    order === 0 ? basis.flexion : order === 1 ? basis.abduction : basis.twist;
  const axis2: IAutoMovieVector3 = order === 1
    ? basis.flexion
    : basis.abduction;
  const axis3: IAutoMovieVector3 = order === 2 ? basis.flexion : basis.twist;

  const div1: number = quaternionNormalizationDivisor(
    axis1.x,
    axis1.y,
    axis1.z,
  );
  const d1x: number = axis1.x / div1;
  const d1y: number = axis1.y / div1;
  const d1z: number = axis1.z / div1;
  const len1: number = Math.sqrt(d1x * d1x + d1y * d1y + d1z * d1z);
  const a1: boolean = len1 !== 0;
  const unit1: boolean = len1 === 1;
  const z1x: number = a1 ? d1x * 0 : 0;
  const z1y: number = a1 ? d1y * 0 : 0;
  const z1z: number = a1 ? d1z * 0 : 0;

  const div2: number = quaternionNormalizationDivisor(
    axis2.x,
    axis2.y,
    axis2.z,
  );
  const d2x: number = axis2.x / div2;
  const d2y: number = axis2.y / div2;
  const d2z: number = axis2.z / div2;
  const len2: number = Math.sqrt(d2x * d2x + d2y * d2y + d2z * d2z);
  const a2: boolean = len2 !== 0;
  const unit2: boolean = len2 === 1;
  const z2x: number = a2 ? d2x * 0 : 0;
  const z2y: number = a2 ? d2y * 0 : 0;
  const z2z: number = a2 ? d2z * 0 : 0;

  const div3: number = quaternionNormalizationDivisor(
    axis3.x,
    axis3.y,
    axis3.z,
  );
  const d3x: number = axis3.x / div3;
  const d3y: number = axis3.y / div3;
  const d3z: number = axis3.z / div3;
  const len3: number = Math.sqrt(d3x * d3x + d3y * d3y + d3z * d3z);
  const a3: boolean = len3 !== 0;
  const unit3: boolean = len3 === 1;
  const z3x: number = a3 ? d3x * 0 : 0;
  const z3y: number = a3 ? d3y * 0 : 0;
  const z3z: number = a3 ? d3z * 0 : 0;

  // Exact zero-angle products matching multiply(z1, multiply(z2, z3)).
  const z23x: number = z3x + z2x + z2y * z3z - z2z * z3y;
  const z23y: number = z3y - z2x * z3z + z2y + z2z * z3x;
  const z23z: number = z3z + z2x * z3y - z2y * z3x + z2z;
  const z23w: number = 1 - z2x * z3x - z2y * z3y - z2z * z3z;

  const z123x: number = z23x + z1x * z23w + z1y * z23z - z1z * z23y;
  const z123y: number = z23y - z1x * z23z + z1y * z23w + z1z * z23x;
  const z123z: number = z23z + z1x * z23y - z1y * z23x + z1z * z23w;
  const z123w: number = z23w - z1x * z23x - z1y * z23y - z1z * z23z;

  const cleanZero1: boolean =
    !Object.is(z1x, -0) && !Object.is(z1y, -0) && !Object.is(z1z, -0);
  const cleanZero2: boolean =
    !Object.is(z2x, -0) && !Object.is(z2y, -0) && !Object.is(z2z, -0);
  const cleanZero3: boolean =
    !Object.is(z3x, -0) && !Object.is(z3y, -0) && !Object.is(z3z, -0);
  const cleanZero23: boolean =
    !Object.is(z23x, -0) && !Object.is(z23y, -0) && !Object.is(z23z, -0);
  // Fast specialized path for unit-axis joints (covering all canonical
  // humanoid joints, including those with negative axis components or rest
  // frames): eliminates unit/axis-existence checks and specializes order and
  // zero-frame flags at preparation time.
  if (a1 && a2 && a3 && unit1 && unit2 && unit3) {
    const hasAnyFrame: boolean = hasFFrame || hasAFrame || hasTFrame;
    const halfDeg2Rad: number = DEG2RAD * 0.5;
    if (!hasAnyFrame && cleanZero1 && cleanZero2 && cleanZero3 && cleanZero23) {
      const composeClean = (
        rows: Float64Array,
        at: number,
        deg1: number,
        deg2: number,
        deg3: number,
      ): void => {
        if (at < 0) return;
        const nz1: boolean = deg1 !== 0 || 1 / deg1 < 0;
        const nz2: boolean = deg2 !== 0 || 1 / deg2 < 0;
        const nz3: boolean = deg3 !== 0 || 1 / deg3 < 0;
        if (!nz1 && !nz2 && !nz3) {
          rows[at] = z123x;
          rows[at + 1] = z123y;
          rows[at + 2] = z123z;
          rows[at + 3] = z123w;
          return;
        }
        if (nz1 && !nz2 && !nz3) {
          const h1: number = deg1 * halfDeg2Rad;
          const s1: number = Math.sin(h1);
          const q1w: number = Math.cos(h1);
          const q1x: number = d1x * s1;
          const q1y: number = d1y * s1;
          const q1z: number = d1z * s1;
          if (q1w > 0 || (q1w === 0 && 1 / q1w > 0)) {
            rows[at] = q1x + 0;
            rows[at + 1] = q1y + 0;
            rows[at + 2] = q1z + 0;
            rows[at + 3] = q1w;
            return;
          }
          rows[at] = q1w * z23x + q1x * z23w + q1y * z23z - q1z * z23y;
          rows[at + 1] = q1w * z23y - q1x * z23z + q1y * z23w + q1z * z23x;
          rows[at + 2] = q1w * z23z + q1x * z23y - q1y * z23x + q1z * z23w;
          rows[at + 3] = q1w * z23w - q1x * z23x - q1y * z23y - q1z * z23z;
          return;
        }
        let bx: number;
        let by: number;
        let bz: number;
        let bw: number;
        if (nz2 && nz3) {
          const h2: number = deg2 * halfDeg2Rad;
          const s2: number = Math.sin(h2);
          const q2x: number = d2x * s2;
          const q2y: number = d2y * s2;
          const q2z: number = d2z * s2;
          const q2w: number = Math.cos(h2);
          const h3: number = deg3 * halfDeg2Rad;
          const s3: number = Math.sin(h3);
          const q3x: number = d3x * s3;
          const q3y: number = d3y * s3;
          const q3z: number = d3z * s3;
          const q3w: number = Math.cos(h3);
          bx = q2w * q3x + q2x * q3w + q2y * q3z - q2z * q3y;
          by = q2w * q3y - q2x * q3z + q2y * q3w + q2z * q3x;
          bz = q2w * q3z + q2x * q3y - q2y * q3x + q2z * q3w;
          bw = q2w * q3w - q2x * q3x - q2y * q3y - q2z * q3z;
        } else if (nz2) {
          const h2: number = deg2 * halfDeg2Rad;
          const s2: number = Math.sin(h2);
          const q2x: number = d2x * s2;
          const q2y: number = d2y * s2;
          const q2z: number = d2z * s2;
          const q2w: number = Math.cos(h2);
          if (q2w > 0 || (q2w === 0 && 1 / q2w > 0)) {
            bx = q2x + 0;
            by = q2y + 0;
            bz = q2z + 0;
            bw = q2w;
          } else {
            bx = q2w * z3x + q2x + q2y * z3z - q2z * z3y;
            by = q2w * z3y - q2x * z3z + q2y + q2z * z3x;
            bz = q2w * z3z + q2x * z3y - q2y * z3x + q2z;
            bw = q2w - q2x * z3x - q2y * z3y - q2z * z3z;
          }
        } else {
          const h3: number = deg3 * halfDeg2Rad;
          const s3: number = Math.sin(h3);
          const q3x: number = d3x * s3;
          const q3y: number = d3y * s3;
          const q3z: number = d3z * s3;
          const q3w: number = Math.cos(h3);
          if (q3w > 0 || (q3w === 0 && 1 / q3w > 0)) {
            bx = q3x + 0;
            by = q3y + 0;
            bz = q3z + 0;
            bw = q3w;
          } else {
            bx = q3x + z2x * q3w + z2y * q3z - z2z * q3y;
            by = q3y - z2x * q3z + z2y * q3w + z2z * q3x;
            bz = q3z + z2x * q3y - z2y * q3x + z2z * q3w;
            bw = q3w - z2x * q3x - z2y * q3y - z2z * q3z;
          }
        }
        if (!nz1) {
          if (bw > 0 || (bw === 0 && 1 / bw > 0)) {
            rows[at] = bx + 0;
            rows[at + 1] = by + 0;
            rows[at + 2] = bz + 0;
            rows[at + 3] = bw;
            return;
          }
          rows[at] = bx + z1x * bw + z1y * bz - z1z * by;
          rows[at + 1] = by - z1x * bz + z1y * bw + z1z * bx;
          rows[at + 2] = bz + z1x * by - z1y * bx + z1z * bw;
          rows[at + 3] = bw - z1x * bx - z1y * by - z1z * bz;
          return;
        }
        const h1: number = deg1 * halfDeg2Rad;
        const s1: number = Math.sin(h1);
        const q1x: number = d1x * s1;
        const q1y: number = d1y * s1;
        const q1z: number = d1z * s1;
        const q1w: number = Math.cos(h1);
        rows[at] = q1w * bx + q1x * bw + q1y * bz - q1z * by;
        rows[at + 1] = q1w * by - q1x * bz + q1y * bw + q1z * bx;
        rows[at + 2] = q1w * bz + q1x * by - q1y * bx + q1z * bw;
        rows[at + 3] = q1w * bw - q1x * bx - q1y * by - q1z * bz;
      };
      if (order === 0) {
        return (
          rows: Float64Array,
          at: number,
          flexion: number | null,
          abduction: number | null,
          twist: number | null,
        ): void =>
          composeClean(
            rows,
            at,
            flexion === null ? 0 : flexion,
            abduction === null ? 0 : abduction,
            twist === null ? 0 : twist,
          );
      }
      if (order === 1) {
        return (
          rows: Float64Array,
          at: number,
          flexion: number | null,
          abduction: number | null,
          twist: number | null,
        ): void =>
          composeClean(
            rows,
            at,
            abduction === null ? 0 : abduction,
            flexion === null ? 0 : flexion,
            twist === null ? 0 : twist,
          );
      }
      return (
        rows: Float64Array,
        at: number,
        flexion: number | null,
        abduction: number | null,
        twist: number | null,
      ): void =>
        composeClean(
          rows,
          at,
          twist === null ? 0 : twist,
          abduction === null ? 0 : abduction,
          flexion === null ? 0 : flexion,
        );
    }
    return (
      rows: Float64Array,
      at: number,
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ): void => {
      if (at < 0) return;
      let rF: number;
      let rA: number;
      let rT: number;
      if (hasAnyFrame) {
        rF =
          flexion === null
            ? 0
            : hasFFrame
              ? (flexion - fNeutral) / fSign
              : flexion;
        rA =
          abduction === null
            ? 0
            : hasAFrame
              ? (abduction - aNeutral) / aSign
              : abduction;
        rT =
          twist === null ? 0 : hasTFrame ? (twist - tNeutral) / tSign : twist;
      } else {
        rF = flexion === null ? 0 : flexion;
        rA = abduction === null ? 0 : abduction;
        rT = twist === null ? 0 : twist;
      }
      const deg1: number = order === 0 ? rF : order === 1 ? rA : rT;
      const deg2: number = order === 1 ? rF : rA;
      const deg3: number = order === 2 ? rF : rT;

      const nz1: boolean = deg1 !== 0 || 1 / deg1 < 0;
      const nz2: boolean = deg2 !== 0 || 1 / deg2 < 0;
      const nz3: boolean = deg3 !== 0 || 1 / deg3 < 0;

      if (!nz1 && !nz2 && !nz3) {
        rows[at] = z123x;
        rows[at + 1] = z123y;
        rows[at + 2] = z123z;
        rows[at + 3] = z123w;
        return;
      }

      if (nz1 && !nz2 && !nz3) {
        const h1: number = deg1 * DEG2RAD * 0.5;
        const s1: number = Math.sin(h1);
        const q1w: number = Math.cos(h1);
        const q1x: number = d1x * s1;
        const q1y: number = d1y * s1;
        const q1z: number = d1z * s1;
        if (cleanZero23 && (q1w > 0 || (q1w === 0 && 1 / q1w > 0))) {
          rows[at] = q1x + 0;
          rows[at + 1] = q1y + 0;
          rows[at + 2] = q1z + 0;
          rows[at + 3] = q1w;
          return;
        }
        rows[at] = q1w * z23x + q1x * z23w + q1y * z23z - q1z * z23y;
        rows[at + 1] = q1w * z23y - q1x * z23z + q1y * z23w + q1z * z23x;
        rows[at + 2] = q1w * z23z + q1x * z23y - q1y * z23x + q1z * z23w;
        rows[at + 3] = q1w * z23w - q1x * z23x - q1y * z23y - q1z * z23z;
        return;
      }

      let bx: number;
      let by: number;
      let bz: number;
      let bw: number;
      if (nz2 && nz3) {
        const h2: number = deg2 * DEG2RAD * 0.5;
        const s2: number = Math.sin(h2);
        const q2x: number = d2x * s2;
        const q2y: number = d2y * s2;
        const q2z: number = d2z * s2;
        const q2w: number = Math.cos(h2);

        const h3: number = deg3 * DEG2RAD * 0.5;
        const s3: number = Math.sin(h3);
        const q3x: number = d3x * s3;
        const q3y: number = d3y * s3;
        const q3z: number = d3z * s3;
        const q3w: number = Math.cos(h3);

        bx = q2w * q3x + q2x * q3w + q2y * q3z - q2z * q3y;
        by = q2w * q3y - q2x * q3z + q2y * q3w + q2z * q3x;
        bz = q2w * q3z + q2x * q3y - q2y * q3x + q2z * q3w;
        bw = q2w * q3w - q2x * q3x - q2y * q3y - q2z * q3z;
      } else if (nz2) {
        const h2: number = deg2 * DEG2RAD * 0.5;
        const s2: number = Math.sin(h2);
        const q2x: number = d2x * s2;
        const q2y: number = d2y * s2;
        const q2z: number = d2z * s2;
        const q2w: number = Math.cos(h2);
        if (cleanZero3 && (q2w > 0 || (q2w === 0 && 1 / q2w > 0))) {
          bx = q2x + 0;
          by = q2y + 0;
          bz = q2z + 0;
          bw = q2w;
        } else {
          bx = q2w * z3x + q2x + q2y * z3z - q2z * z3y;
          by = q2w * z3y - q2x * z3z + q2y + q2z * z3x;
          bz = q2w * z3z + q2x * z3y - q2y * z3x + q2z;
          bw = q2w - q2x * z3x - q2y * z3y - q2z * z3z;
        }
      } else {
        const h3: number = deg3 * DEG2RAD * 0.5;
        const s3: number = Math.sin(h3);
        const q3x: number = d3x * s3;
        const q3y: number = d3y * s3;
        const q3z: number = d3z * s3;
        const q3w: number = Math.cos(h3);
        if (cleanZero2 && (q3w > 0 || (q3w === 0 && 1 / q3w > 0))) {
          bx = q3x + 0;
          by = q3y + 0;
          bz = q3z + 0;
          bw = q3w;
        } else {
          bx = q3x + z2x * q3w + z2y * q3z - z2z * q3y;
          by = q3y - z2x * q3z + z2y * q3w + z2z * q3x;
          bz = q3z + z2x * q3y - z2y * q3x + z2z * q3w;
          bw = q3w - z2x * q3x - z2y * q3y - z2z * q3z;
        }
      }

      if (!nz1) {
        if (cleanZero1 && (bw > 0 || (bw === 0 && 1 / bw > 0))) {
          rows[at] = bx + 0;
          rows[at + 1] = by + 0;
          rows[at + 2] = bz + 0;
          rows[at + 3] = bw;
          return;
        }
        rows[at] = bx + z1x * bw + z1y * bz - z1z * by;
        rows[at + 1] = by - z1x * bz + z1y * bw + z1z * bx;
        rows[at + 2] = bz + z1x * by - z1y * bx + z1z * bw;
        rows[at + 3] = bw - z1x * bx - z1y * by - z1z * bz;
        return;
      }

      const h1: number = deg1 * DEG2RAD * 0.5;
      const s1: number = Math.sin(h1);
      const q1x: number = d1x * s1;
      const q1y: number = d1y * s1;
      const q1z: number = d1z * s1;
      const q1w: number = Math.cos(h1);

      rows[at] = q1w * bx + q1x * bw + q1y * bz - q1z * by;
      rows[at + 1] = q1w * by - q1x * bz + q1y * bw + q1z * bx;
      rows[at + 2] = q1w * bz + q1x * by - q1y * bx + q1z * bw;
      rows[at + 3] = q1w * bw - q1x * bx - q1y * by - q1z * bz;
    };
  }

  return (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): void => {
    if (at < 0) return;
    const rF: number =
      flexion === null ? 0 : hasFFrame ? (flexion - fNeutral) / fSign : flexion;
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

    const nz1: boolean = a1 && (deg1 !== 0 || 1 / deg1 < 0);
    const nz2: boolean = a2 && (deg2 !== 0 || 1 / deg2 < 0);
    const nz3: boolean = a3 && (deg3 !== 0 || 1 / deg3 < 0);

    if (!nz1 && !nz2 && !nz3) {
      rows[at] = z123x;
      rows[at + 1] = z123y;
      rows[at + 2] = z123z;
      rows[at + 3] = z123w;
      return;
    }

    let q1x: number = z1x;
    let q1y: number = z1y;
    let q1z: number = z1z;
    let q1w: number = 1;
    if (nz1) {
      const h1: number = (deg1 * DEG2RAD) / 2;
      const s1: number = unit1 ? Math.sin(h1) : Math.sin(h1) / len1;
      q1x = d1x * s1;
      q1y = d1y * s1;
      q1z = d1z * s1;
      q1w = Math.cos(h1);
      if (!nz2 && !nz3) {
        if (cleanZero23 && (q1w > 0 || (q1w === 0 && 1 / q1w > 0))) {
          rows[at] = q1x + 0;
          rows[at + 1] = q1y + 0;
          rows[at + 2] = q1z + 0;
          rows[at + 3] = q1w;
          return;
        }
        rows[at] = q1w * z23x + q1x * z23w + q1y * z23z - q1z * z23y;
        rows[at + 1] = q1w * z23y - q1x * z23z + q1y * z23w + q1z * z23x;
        rows[at + 2] = q1w * z23z + q1x * z23y - q1y * z23x + q1z * z23w;
        rows[at + 3] = q1w * z23w - q1x * z23x - q1y * z23y - q1z * z23z;
        return;
      }
    }

    let bx: number;
    let by: number;
    let bz: number;
    let bw: number;
    if (nz2 && nz3) {
      const h2: number = (deg2 * DEG2RAD) / 2;
      const s2: number = unit2 ? Math.sin(h2) : Math.sin(h2) / len2;
      const q2x: number = d2x * s2;
      const q2y: number = d2y * s2;
      const q2z: number = d2z * s2;
      const q2w: number = Math.cos(h2);

      const h3: number = (deg3 * DEG2RAD) / 2;
      const s3: number = unit3 ? Math.sin(h3) : Math.sin(h3) / len3;
      const q3x: number = d3x * s3;
      const q3y: number = d3y * s3;
      const q3z: number = d3z * s3;
      const q3w: number = Math.cos(h3);

      bx = q2w * q3x + q2x * q3w + q2y * q3z - q2z * q3y;
      by = q2w * q3y - q2x * q3z + q2y * q3w + q2z * q3x;
      bz = q2w * q3z + q2x * q3y - q2y * q3x + q2z * q3w;
      bw = q2w * q3w - q2x * q3x - q2y * q3y - q2z * q3z;
    } else if (nz2) {
      const h2: number = (deg2 * DEG2RAD) / 2;
      const s2: number = unit2 ? Math.sin(h2) : Math.sin(h2) / len2;
      const q2x: number = d2x * s2;
      const q2y: number = d2y * s2;
      const q2z: number = d2z * s2;
      const q2w: number = Math.cos(h2);
      if (cleanZero3 && (q2w > 0 || (q2w === 0 && 1 / q2w > 0))) {
        bx = q2x + 0;
        by = q2y + 0;
        bz = q2z + 0;
        bw = q2w;
      } else {
        bx = q2w * z3x + q2x + q2y * z3z - q2z * z3y;
        by = q2w * z3y - q2x * z3z + q2y + q2z * z3x;
        bz = q2w * z3z + q2x * z3y - q2y * z3x + q2z;
        bw = q2w - q2x * z3x - q2y * z3y - q2z * z3z;
      }
    } else {
      const h3: number = (deg3 * DEG2RAD) / 2;
      const s3: number = unit3 ? Math.sin(h3) : Math.sin(h3) / len3;
      const q3x: number = d3x * s3;
      const q3y: number = d3y * s3;
      const q3z: number = d3z * s3;
      const q3w: number = Math.cos(h3);
      if (cleanZero2 && (q3w > 0 || (q3w === 0 && 1 / q3w > 0))) {
        bx = q3x + 0;
        by = q3y + 0;
        bz = q3z + 0;
        bw = q3w;
      } else {
        bx = q3x + z2x * q3w + z2y * q3z - z2z * q3y;
        by = q3y - z2x * q3z + z2y * q3w + z2z * q3x;
        bz = q3z + z2x * q3y - z2y * q3x + z2z * q3w;
        bw = q3w - z2x * q3x - z2y * q3y - z2z * q3z;
      }
    }

    if (!nz1 && cleanZero1 && (bw > 0 || (bw === 0 && 1 / bw > 0))) {
      rows[at] = bx + 0;
      rows[at + 1] = by + 0;
      rows[at + 2] = bz + 0;
      rows[at + 3] = bw;
      return;
    }

    rows[at] = q1w * bx + q1x * bw + q1y * bz - q1z * by;
    rows[at + 1] = q1w * by - q1x * bz + q1y * bw + q1z * bx;
    rows[at + 2] = q1w * bz + q1x * by - q1y * bx + q1z * bw;
    rows[at + 3] = q1w * bw - q1x * bx - q1y * by - q1z * bz;
  };
}

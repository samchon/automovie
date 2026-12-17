import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";

/**
 * Blend rigid motions with the identity by their weights, as the engine skins
 * a vertex whose remaining joints stay still: the dual quaternion linear
 * blend normalized by its real part, each quaternion first aligned with the
 * heaviest joint's, or the linear blend of the maps. `solve` applies the
 * inverse of the blend's linear part.
 *
 * Reference: L. Kavan, S. Collins, J. Zara and C. O'Sullivan, "Geometric
 * skinning with approximate dual quaternion blending", ACM TOG 27(4), 2008.
 *
 * @param motions The moving joints' motions.
 * @param weights Their weights; the identity takes the rest of one.
 * @param method The skin's blend.
 * @returns The blend's map and the inverse of its linear part.
 */
export function blendHumanSkinMotions(
  motions: readonly IHumanRigidMotion[],
  weights: readonly number[],
  method: "linear" | "dual-quaternion",
): {
  apply: (point: readonly number[], out: number[]) => void;
  solve: (vector: readonly number[], out: number[]) => void;
} {
  let still: number = 1;
  const count: number = weights.length;
  for (let i: number = 0; i < count; ++i) still -= weights[i]!;
  if (method === "dual-quaternion") {
    // The heaviest joint's quaternion, the identity's (0, 0, 0, 1) when it
    // outweighs every motion.
    let piv0: number = 0;
    let piv1: number = 0;
    let piv2: number = 0;
    let piv3: number = 1;
    let heaviest: number = still;
    for (let i: number = 0; i < motions.length; ++i) {
      const wi: number = weights[i]!;
      if (wi > heaviest) {
        heaviest = wi;
        const rot: readonly number[] = motions[i]!.rotation;
        piv0 = rot[0]!;
        piv1 = rot[1]!;
        piv2 = rot[2]!;
        piv3 = rot[3]!;
      }
    }
    let real0: number = 0;
    let real1: number = 0;
    let real2: number = 0;
    let real3: number = still * Math.sign(piv3 || 1);
    let dual0: number = 0;
    let dual1: number = 0;
    let dual2: number = 0;
    let dual3: number = 0;
    for (let i: number = 0; i < motions.length; ++i) {
      const m: IHumanRigidMotion = motions[i]!;
      const q: readonly number[] = m.rotation;
      const qx: number = q[0]!;
      const qy: number = q[1]!;
      const qz: number = q[2]!;
      const qw: number = q[3]!;
      const dot: number = qx * piv0 + qy * piv1 + qz * piv2 + qw * piv3;
      const w: number = weights[i]! * (dot < 0 ? -1 : 1);
      const t: readonly number[] = m.translation;
      const tx: number = t[0]!;
      const ty: number = t[1]!;
      const tz: number = t[2]!;
      // The dual part of x -> R x + t is (t, 0) q / 2.
      dual0 += w * 0.5 * (tx * qw + ty * qz - tz * qy);
      dual1 += w * 0.5 * (-tx * qz + ty * qw + tz * qx);
      dual2 += w * 0.5 * (tx * qy - ty * qx + tz * qw);
      dual3 += w * 0.5 * (-tx * qx - ty * qy - tz * qz);
      real0 += w * qx;
      real1 += w * qy;
      real2 += w * qz;
      real3 += w * qw;
    }
    const length: number = Math.hypot(real0, real1, real2, real3);
    const rx: number = real0 / length;
    const ry: number = real1 / length;
    const rz: number = real2 / length;
    const rw: number = real3 / length;
    const ex: number = dual0 / length;
    const ey: number = dual1 / length;
    const ez: number = dual2 / length;
    const ew: number = dual3 / length;
    // translation = 2 (rw d - dw r + r x d), as the engine's blend reads it.
    const s0: number = 2 * (rw * ex - ew * rx + (ry * ez - rz * ey));
    const s1: number = 2 * (rw * ey - ew * ry + (rz * ex - rx * ez));
    const s2: number = 2 * (rw * ez - ew * rz + (rx * ey - ry * ex));
    const m0: number = 1 - 2 * (ry * ry + rz * rz);
    const m1: number = 2 * (rx * ry - rz * rw);
    const m2: number = 2 * (rx * rz + ry * rw);
    const m3: number = 2 * (rx * ry + rz * rw);
    const m4: number = 1 - 2 * (rx * rx + rz * rz);
    const m5: number = 2 * (ry * rz - rx * rw);
    const m6: number = 2 * (rx * rz - ry * rw);
    const m7: number = 2 * (ry * rz + rx * rw);
    const m8: number = 1 - 2 * (rx * rx + ry * ry);
    return {
      apply: (point: readonly number[], out: number[]): void => {
        const px: number = point[0]!;
        const py: number = point[1]!;
        const pz: number = point[2]!;
        out[0] = m0 * px + m1 * py + m2 * pz + s0;
        out[1] = m3 * px + m4 * py + m5 * pz + s1;
        out[2] = m6 * px + m7 * py + m8 * pz + s2;
      },
      solve: (vector: readonly number[], out: number[]): void => {
        // The rotation's inverse is its transpose.
        const vx: number = vector[0]!;
        const vy: number = vector[1]!;
        const vz: number = vector[2]!;
        out[0] = m0 * vx + m3 * vy + m6 * vz;
        out[1] = m1 * vx + m4 * vy + m7 * vz;
        out[2] = m2 * vx + m5 * vy + m8 * vz;
      },
    };
  }
  // still x + sum w (R x + t): the linear part still I + sum w R.
  let m0: number = still;
  let m1: number = 0;
  let m2: number = 0;
  let m3: number = 0;
  let m4: number = still;
  let m5: number = 0;
  let m6: number = 0;
  let m7: number = 0;
  let m8: number = still;
  let t0: number = 0;
  let t1: number = 0;
  let t2: number = 0;
  for (let i: number = 0; i < motions.length; ++i) {
    const motion: IHumanRigidMotion = motions[i]!;
    const w: number = weights[i]!;
    const q: readonly number[] = motion.rotation;
    const x: number = q[0]!;
    const y: number = q[1]!;
    const z: number = q[2]!;
    const qw: number = q[3]!;
    m0 += w * (1 - 2 * (y * y + z * z));
    m1 += w * (2 * (x * y - z * qw));
    m2 += w * (2 * (x * z + y * qw));
    m3 += w * (2 * (x * y + z * qw));
    m4 += w * (1 - 2 * (x * x + z * z));
    m5 += w * (2 * (y * z - x * qw));
    m6 += w * (2 * (x * z - y * qw));
    m7 += w * (2 * (y * z + x * qw));
    m8 += w * (1 - 2 * (x * x + y * y));
    t0 += w * motion.translation[0];
    t1 += w * motion.translation[1];
    t2 += w * motion.translation[2];
  }
  const a0: number = m4 * m8 - m5 * m7;
  const a1: number = m2 * m7 - m1 * m8;
  const a2: number = m1 * m5 - m2 * m4;
  const a3: number = m5 * m6 - m3 * m8;
  const a4: number = m0 * m8 - m2 * m6;
  const a5: number = m2 * m3 - m0 * m5;
  const a6: number = m3 * m7 - m4 * m6;
  const a7: number = m1 * m6 - m0 * m7;
  const a8: number = m0 * m4 - m1 * m3;
  const det: number = m0 * a0 - m1 * (m3 * m8 -
    m5 * m6) +
    m2 * (m3 * m7 -
    m4 * m6);
  const i0: number = a0 / det;
  const i1: number = a1 / det;
  const i2: number = a2 / det;
  const i3: number = a3 / det;
  const i4: number = a4 / det;
  const i5: number = a5 / det;
  const i6: number = a6 / det;
  const i7: number = a7 / det;
  const i8: number = a8 / det;
  return {
    apply: (point: readonly number[], out: number[]): void => {
      const px: number = point[0]!;
      const py: number = point[1]!;
      const pz: number = point[2]!;
      out[0] = m0 * px + m1 * py + m2 * pz + t0;
      out[1] = m3 * px + m4 * py + m5 * pz + t1;
      out[2] = m6 * px + m7 * py + m8 * pz + t2;
    },
    solve: (vector: readonly number[], out: number[]): void => {
      const vx: number = vector[0]!;
      const vy: number = vector[1]!;
      const vz: number = vector[2]!;
      out[0] = i0 * vx + i1 * vy + i2 * vz;
      out[1] = i3 * vx + i4 * vy + i5 * vz;
      out[2] = i6 * vx + i7 * vy + i8 * vz;
    },
  };
}

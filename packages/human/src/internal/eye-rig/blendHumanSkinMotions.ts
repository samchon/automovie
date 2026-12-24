import type { IHumanRigidMotion } from "../face-motion/IHumanRigidMotion";

/**
 * Blend rigid motions with the identity by their weights, as the engine skins
 * a vertex whose remaining joints stay still: the dual quaternion linear
 * blend normalized by its real part, each quaternion first aligned with the
 * heaviest joint's. `solve` applies the inverse of the blend's rotation.
 *
 * Reference: L. Kavan, S. Collins, J. Zara and C. O'Sullivan, "Geometric
 * skinning with approximate dual quaternion blending", ACM TOG 27(4), 2008.
 *
 * @param motions The moving joints' motions.
 * @param weights Their weights; the identity takes the rest of one.
 * @returns The blend's map and the inverse of its rotation.
 */
export function blendHumanSkinMotions(
  motions: readonly IHumanRigidMotion[],
  weights: readonly number[],
): {
  apply: (point: readonly number[], out: number[]) => void;
  solve: (vector: readonly number[], out: number[]) => void;
} {
  let still: number = 1;
  const count: number = weights.length;
  for (let i: number = 0; i < count; ++i) still -= weights[i]!;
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

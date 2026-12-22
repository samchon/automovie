import type { IAutoMovieQuaternion } from "@automovie/interface";

import { normalize } from "./quaternion";

/**
 * Symmetric 3x3 Jacobi eigendecomposition of `A` (row-major length 9),
 * returning eigenvalues `d` (length 3) and orthonormal eigenvector columns `V`
 * (row-major 3x3, column `k` is `[V[k], V[3+k], V[6+k]]`).
 */
function jacobiSymmetric3(aIn: ArrayLike<number>): {
  readonly d: Float64Array;
  readonly V: Float64Array;
} {
  const A: Float64Array = Float64Array.from(aIn);
  const V: Float64Array = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const pairs: readonly (readonly [number, number])[] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  for (let sweep: number = 0; sweep < 50; ++sweep) {
    let maxOff: number = 0;
    for (const [p, q] of pairs) {
      const apq: number = Math.abs(A[3 * p + q]!);
      if (apq > maxOff) maxOff = apq;
    }
    if (maxOff <= 1e-15 * (Math.abs(A[0]!) + Math.abs(A[4]!) + Math.abs(A[8]!) + 1))
      break;
    for (const [p, q] of pairs) {
      const apq: number = A[3 * p + q]!;
      if (apq === 0) continue;
      const app: number = A[3 * p + p]!;
      const aqq: number = A[3 * q + q]!;
      const tau: number = (aqq - app) / (2 * apq);
      const t: number =
        tau >= 0
          ? 1 / (tau + Math.sqrt(1 + tau * tau))
          : -1 / (-tau + Math.sqrt(1 + tau * tau));
      const c: number = 1 / Math.sqrt(1 + t * t);
      const s: number = t * c;
      A[3 * p + p] = app - t * apq;
      A[3 * q + q] = aqq + t * apq;
      A[3 * p + q] = 0;
      A[3 * q + p] = 0;
      const r: number = 3 - p - q;
      const arp: number = A[3 * r + p]!;
      const arq: number = A[3 * r + q]!;
      A[3 * r + p] = c * arp - s * arq;
      A[3 * p + r] = A[3 * r + p]!;
      A[3 * r + q] = s * arp + c * arq;
      A[3 * q + r] = A[3 * r + q]!;
      for (let row: number = 0; row < 3; ++row) {
        const vp: number = V[3 * row + p]!;
        const vq: number = V[3 * row + q]!;
        V[3 * row + p] = c * vp - s * vq;
        V[3 * row + q] = s * vp + c * vq;
      }
    }
  }
  return { d: new Float64Array([A[0]!, A[4]!, A[8]!]), V };
}

function matrix3ToQuaternion(R: readonly number[]): IAutoMovieQuaternion {
  // Shepperd's method on proper orthogonal 3x3 row-major matrix R.
  const r00 = R[0]!, r01 = R[1]!, r02 = R[2]!;
  const r10 = R[3]!, r11 = R[4]!, r12 = R[5]!;
  const r20 = R[6]!, r21 = R[7]!, r22 = R[8]!;
  const trace: number = r00 + r11 + r22;
  let x: number, y: number, z: number, w: number;
  if (trace > 0) {
    const s: number = 2 * Math.sqrt(trace + 1);
    w = 0.25 * s;
    x = (r21 - r12) / s;
    y = (r02 - r20) / s;
    z = (r10 - r01) / s;
  } else if (r00 > r11 && r00 > r22) {
    const s: number = 2 * Math.sqrt(1 + r00 - r11 - r22);
    w = (r21 - r12) / s;
    x = 0.25 * s;
    y = (r01 + r10) / s;
    z = (r02 + r20) / s;
  } else if (r11 > r22) {
    const s: number = 2 * Math.sqrt(1 + r11 - r00 - r22);
    w = (r02 - r20) / s;
    x = (r01 + r10) / s;
    y = 0.25 * s;
    z = (r12 + r21) / s;
  } else {
    const s: number = 2 * Math.sqrt(1 + r22 - r00 - r11);
    w = (r10 - r01) / s;
    x = (r02 + r20) / s;
    y = (r12 + r21) / s;
    z = 0.25 * s;
  }
  return normalize(w < 0 ? { x: -x, y: -y, z: -z, w: -w } : { x, y, z, w });
}

/**
 * Weighted chordal L2 mean on `SO(3)`: computes the unique closest proper
 * rotation `R_bar = U diag(1, 1, det(U V^T)) V^T` to `M = sum(w_i R_i)` in
 * binary64, returning `null` if total weight is non-positive or `M` has an
 * ambiguous/singular projection onto `SO(3)`.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/initialization/pnp.py:85-185`,
 * `gnm/prediction/fitter/math.py:359-388`, and Moakher (2002).
 */
export function averageRotationsChordal(
  rotations: readonly IAutoMovieQuaternion[],
  weights?: readonly number[],
): IAutoMovieQuaternion | null {
  const count: number = rotations.length;
  if (count === 0) return null;
  if (weights !== undefined && weights.length !== count) return null;

  const M: Float64Array = new Float64Array(9);
  let totalWeight: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const w: number = weights === undefined ? 1 : weights[i]!;
    if (w < 0) return null;
    if (w === 0) continue;
    totalWeight += w;
    const q: IAutoMovieQuaternion = normalize(rotations[i]!);
    const xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
    const xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
    const wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
    M[0] = M[0]! + w * (1 - 2 * (yy + zz));
    M[1] = M[1]! + w * (2 * (xy - wz));
    M[2] = M[2]! + w * (2 * (xz + wy));
    M[3] = M[3]! + w * (2 * (xy + wz));
    M[4] = M[4]! + w * (1 - 2 * (xx + zz));
    M[5] = M[5]! + w * (2 * (yz - wx));
    M[6] = M[6]! + w * (2 * (xz - wy));
    M[7] = M[7]! + w * (2 * (yz + wx));
    M[8] = M[8]! + w * (1 - 2 * (xx + yy));
  }
  if (totalWeight <= 0) return null;

  // Compute M^T M and its sorted eigendecomposition V * diag(sigma^2) * V^T.
  const mtm: Float64Array = new Float64Array(9);
  for (let i: number = 0; i < 3; ++i) {
    for (let j: number = 0; j < 3; ++j) {
      mtm[3 * i + j] =
        M[i]! * M[j]! + M[3 + i]! * M[3 + j]! + M[6 + i]! * M[6 + j]!;
    }
  }
  const { d, V: rawV } = jacobiSymmetric3(mtm);
  const order: number[] = [0, 1, 2].sort((a, b) => d[b]! - d[a]!);
  const s0: number = Math.sqrt(Math.max(0, d[order[0]!]!));
  const s1: number = Math.sqrt(Math.max(0, d[order[1]!]!));
  const s2: number = Math.sqrt(Math.max(0, d[order[2]!]!));
  if (s0 <= 0) return null;

  // Orthonormal right singular vectors V = [v0, v1, v2] (ensure det(V) = +1).
  const V: Float64Array = new Float64Array(9);
  for (let col: number = 0; col < 3; ++col) {
    const src: number = order[col]!;
    V[col] = rawV[src]!;
    V[3 + col] = rawV[3 + src]!;
    V[6 + col] = rawV[6 + src]!;
  }
  const detV: number =
    V[0]! * (V[4]! * V[8]! - V[5]! * V[7]!) -
    V[1]! * (V[3]! * V[8]! - V[5]! * V[6]!) +
    V[2]! * (V[3]! * V[7]! - V[4]! * V[6]!);
  if (detV < 0) {
    V[2] = -V[2]!;
    V[5] = -V[5]!;
    V[8] = -V[8]!;
  }

  // Left singular vectors u_k = (M v_k) / s_k for k = 0, 1, then u_2 = u_0 x u_1
  // (which enforces det(U) = +1 and hence det(U V^T) = +1 directly!).
  const mv = (col: number): [number, number, number] => [
    M[0]! * V[col]! + M[1]! * V[3 + col]! + M[2]! * V[6 + col]!,
    M[3]! * V[col]! + M[4]! * V[3 + col]! + M[5]! * V[6 + col]!,
    M[6]! * V[col]! + M[7]! * V[3 + col]! + M[8]! * V[6 + col]!,
  ];
  const detM: number =
    M[0]! * (M[4]! * M[8]! - M[5]! * M[7]!) -
    M[1]! * (M[3]! * M[8]! - M[5]! * M[6]!) +
    M[2]! * (M[3]! * M[7]! - M[4]! * M[6]!);
  const detSign: number = detM >= 0 ? 1 : -1;
  // Uniqueness condition for SO(3) projection: s_1 + detSign * s_2 > 0.
  if (s1 + detSign * s2 <= 1e-12 * s0) return null;

  const u0Raw = mv(0);
  const u0Len: number = Math.hypot(u0Raw[0], u0Raw[1], u0Raw[2]);
  if (u0Len <= 0) return null;
  const u0: [number, number, number] = [
    u0Raw[0] / u0Len,
    u0Raw[1] / u0Len,
    u0Raw[2] / u0Len,
  ];
  const u1Raw = mv(1);
  // Orthogonalize u1 against u0 for binary64 precision.
  const dot01: number =
    u0[0] * u1Raw[0] + u0[1] * u1Raw[1] + u0[2] * u1Raw[2];
  const u1Orth: [number, number, number] = [
    u1Raw[0] - dot01 * u0[0],
    u1Raw[1] - dot01 * u0[1],
    u1Raw[2] - dot01 * u0[2],
  ];
  const u1Len: number = Math.hypot(u1Orth[0], u1Orth[1], u1Orth[2]);
  if (u1Len <= 1e-12 * s0) return null;
  const u1: [number, number, number] = [
    u1Orth[0] / u1Len,
    u1Orth[1] / u1Len,
    u1Orth[2] / u1Len,
  ];
  const u2: [number, number, number] = [
    u0[1] * u1[2] - u0[2] * u1[1],
    u0[2] * u1[0] - u0[0] * u1[2],
    u0[0] * u1[1] - u0[1] * u1[0],
  ];

  // R = U * V^T (det(U) = +1, det(V) = +1 => det(R) = +1).
  const R: number[] = new Array<number>(9);
  for (let row: number = 0; row < 3; ++row) {
    for (let col: number = 0; col < 3; ++col) {
      R[3 * row + col] =
        u0[row]! * V[3 * col]! +
        u1[row]! * V[3 * col + 1]! +
        u2[row]! * V[3 * col + 2]!;
    }
  }
  return matrix3ToQuaternion(R);
}

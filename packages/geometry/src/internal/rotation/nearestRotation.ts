import type { IAutoMovieQuaternion } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { normalize } from "./quaternion";
import { readBasisQuaternion } from "./readBasisQuaternion";

/**
 * The closest proper rotation `R = U diag(1, 1, det(U V^T)) V^T` to a row-major
 * 3x3 matrix `M`, or `null` where no single rotation is closest.
 *
 * @reference [GNM](https://github.com/google/GNM): projection onto SO(3), following
 * Moakher (2002)
 * @param M Its greatest number is of the order of 1. Whoever has a matrix of
 *   another size divides it first, which changes no rotation.
 * @param apart Share of the greatest singular value by which the second one,
 *   with the third one added or taken off, must exceed 0. The answer turns
 *   that many times faster than `M` changes, as its inverse says.
 *
 *
 */
export function nearestRotation(
  M: ArrayLike<number>,
  apart: number = weldDistance(1),
): IAutoMovieQuaternion | null {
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
  if (s1 + detSign * s2 <= apart * s0) return null;

  const u0Raw = mv(0);
  const u0Len: number = hypotBinary64(u0Raw[0], u0Raw[1], u0Raw[2]);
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
  const u1Len: number = hypotBinary64(u1Orth[0], u1Orth[1], u1Orth[2]);
  if (u1Len <= weldDistance(s0)) return null;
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
  return readBasisQuaternion(
    R[0]!, R[3]!, R[6]!,
    R[1]!, R[4]!, R[7]!,
    R[2]!, R[5]!, R[8]!,
    // Of both signs of one rotation the one with a scalar part of 0 or more.
    (x, y, z, w) =>
      normalize(w < 0 ? { x: -x, y: -y, z: -z, w: -w } : { x, y, z, w }),
    undefined,
  );
}

/**
 * Symmetric 3x3 Jacobi eigendecomposition of `A` (row-major length 9),
 * returning eigenvalues `d` (length 3) and orthonormal eigenvector columns `V`
 * (row-major 3x3, column `k` is `[V[k], V[3+k], V[6+k]]`).
 *
 * @reference Golub & Van Loan (2013), "Matrix Computations", 4th ed., §8.5.2
 *   (cyclic Jacobi eigensolver; quadratically convergent for 3×3 symmetric matrices).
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
  // 50-sweep iteration cap (dimensionless; 3×3 cyclic Jacobi converges in 4–6 sweeps).
  for (let sweep: number = 0; sweep < 50; ++sweep) {
    let maxOff: number = 0;
    for (const [p, q] of pairs) {
      const apq: number = Math.abs(A[3 * p + q]!);
      if (apq > maxOff) maxOff = apq;
    }
    // Off-diagonal convergence tolerance (`1e-15 ≈ 4.5 * Number.EPSILON`,
    // dimensionless relative to trace scale `|A00| + |A11| + |A22| + 1`).
    if (
      maxOff <=
      1e-15 * (Math.abs(A[0]!) +
      Math.abs(A[4]!) +
      Math.abs(A[8]!) +
      1)
    )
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

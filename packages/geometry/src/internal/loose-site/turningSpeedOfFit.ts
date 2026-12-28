import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The turning speed, radians per second in world axes, of the rotation `R` nearest to a
 * matrix `M` that changes by `M'` in a second.
 *
 * `S = Rᵀ M` is symmetric at every second. Its rate is symmetric only where
 * `(tr(S) 1 - S) u = a`, with `u` the turning speed in the axes of `R` and `a` the
 * antisymmetric part of `Rᵀ M'`. This is solved by the cofactors of the matrix, whose
 * eigenvalues are the sums of two singular values each and are above 0 where one rotation is
 * nearest. Precomputes the 3x3 rotation matrix `R` once so each rate query allocates only
 * the returned vector.
 *
 * @param rotation The nearest rotation.
 * @param matrix `M` by rows.
 * @returns A reader of the spin for each row-major rate matrix, sharing one inverse.
 * @reference [Drake](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/fem/matrix_utilities.cc): one polar derivative for all matrix entries.
 */
export function turningSpeedOfFit(
  rotation: IAutoMovieQuaternion,
  matrix: Float64Array,
): (rate: Float64Array) => IAutoMovieVector3 {
  const { x: qx, y: qy, z: qz, w: qw } = rotation;
  const x2: number = qx + qx;
  const y2: number = qy + qy;
  const z2: number = qz + qz;
  const xx2: number = qx * x2;
  const yy2: number = qy * y2;
  const zz2: number = qz * z2;
  const xy2: number = qx * y2;
  const xz2: number = qx * z2;
  const yz2: number = qy * z2;
  const wx2: number = qw * x2;
  const wy2: number = qw * y2;
  const wz2: number = qw * z2;
  // Row-major 3x3 rotation matrix R of `rotation`.
  const r00: number = 1 - (yy2 + zz2);
  const r01: number = xy2 - wz2;
  const r02: number = xz2 + wy2;
  const r10: number = xy2 + wz2;
  const r11: number = 1 - (xx2 + zz2);
  const r12: number = yz2 - wx2;
  const r20: number = xz2 - wy2;
  const r21: number = yz2 + wx2;
  const r22: number = 1 - (xx2 + yy2);

  // S = R^T M (columns p, q, r).
  const m0: number = matrix[0]!;
  const m1: number = matrix[1]!;
  const m2: number = matrix[2]!;
  const m3: number = matrix[3]!;
  const m4: number = matrix[4]!;
  const m5: number = matrix[5]!;
  const m6: number = matrix[6]!;
  const m7: number = matrix[7]!;
  const m8: number = matrix[8]!;

  const px: number = r00 * m0 + r10 * m3 + r20 * m6;
  const py: number = r01 * m0 + r11 * m3 + r21 * m6;
  const pz: number = r02 * m0 + r12 * m3 + r22 * m6;
  const qxS: number = r00 * m1 + r10 * m4 + r20 * m7;
  const qyS: number = r01 * m1 + r11 * m4 + r21 * m7;
  const qzS: number = r02 * m1 + r12 * m4 + r22 * m7;
  const rx: number = r00 * m2 + r10 * m5 + r20 * m8;
  const ry: number = r01 * m2 + r11 * m5 + r21 * m8;
  const rz: number = r02 * m2 + r12 * m5 + r22 * m8;

  // The matrix to be inverted, symmetric up to the rounding of the rotation.
  const xx: number = qyS + rz;
  const yy: number = px + rz;
  const zz: number = px + qyS;
  const xy: number = -(py + qxS) * 0.5;
  const xz: number = -(pz + rx) * 0.5;
  const yz: number = -(qzS + ry) * 0.5;

  const ax: number = yy * zz - yz * yz;
  const ay: number = xz * yz - xy * zz;
  const az: number = xy * yz - xz * yy;
  const by: number = xx * zz - xz * xz;
  const bz: number = xy * xz - xx * yz;
  const cz: number = xx * yy - xy * xy;
  const invWhole: number = 1 / (xx * ax + xy * ay + xz * az);

  const i00: number = ax * invWhole;
  const i01: number = ay * invWhole;
  const i02: number = az * invWhole;
  const i11: number = by * invWhole;
  const i12: number = bz * invWhole;
  const i22: number = cz * invWhole;

  return (rate: Float64Array): IAutoMovieVector3 => {
    const d0: number = rate[0]!;
    const d1: number = rate[1]!;
    const d2: number = rate[2]!;
    const d3: number = rate[3]!;
    const d4: number = rate[4]!;
    const d5: number = rate[5]!;
    const d6: number = rate[6]!;
    const d7: number = rate[7]!;
    const d8: number = rate[8]!;
    // Only the 6 off-diagonal entries of C = R^T M' are needed for the antisymmetric part.
    const c1z: number = r02 * d1 + r12 * d4 + r22 * d7;
    const c2y: number = r01 * d2 + r11 * d5 + r21 * d8;
    const c2x: number = r00 * d2 + r10 * d5 + r20 * d8;
    const c0z: number = r02 * d0 + r12 * d3 + r22 * d6;
    const c0y: number = r01 * d0 + r11 * d3 + r21 * d6;
    const c1x: number = r00 * d1 + r10 * d4 + r20 * d7;
    const a: number = c1z - c2y;
    const b: number = c2x - c0z;
    const c: number = c0y - c1x;
    const ux: number = i00 * a + i01 * b + i02 * c;
    const uy: number = i01 * a + i11 * b + i12 * c;
    const uz: number = i02 * a + i12 * b + i22 * c;
    return {
      x: r00 * ux + r01 * uy + r02 * uz,
      y: r10 * ux + r11 * uy + r12 * uz,
      z: r20 * ux + r21 * uy + r22 * uz,
    };
  };
}

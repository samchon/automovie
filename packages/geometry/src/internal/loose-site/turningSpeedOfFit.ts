import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";

/**
 * The turning speed, radians per second in world axes, of the rotation `R` nearest to a
 * matrix `M` that changes by `M'` in a second.
 *
 * `S = Rᵀ M` is symmetric at every second. Its rate is symmetric only where
 * `(tr(S) 1 - S) u = a`, with `u` the turning speed in the axes of `R` and `a` the
 * antisymmetric part of `Rᵀ M'`. This is solved by the cofactors of the matrix, whose
 * eigenvalues are the sums of two singular values each and are above 0 where one rotation is
 * nearest.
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
  const back: IAutoMovieQuaternion = {
    x: -rotation.x,
    y: -rotation.y,
    z: -rotation.z,
    w: rotation.w,
  };
  const turnBack: (numbers: Float64Array) => readonly IAutoMovieVector3[] = (
    numbers: Float64Array,
  ): readonly IAutoMovieVector3[] =>
    [0, 1, 2].map((column: number): IAutoMovieVector3 =>
      rotateVector(back, {
        x: numbers[column]!,
        y: numbers[3 + column]!,
        z: numbers[6 + column]!,
      }),
    );
  const stretch: readonly IAutoMovieVector3[] = turnBack(matrix);
  const [p, q, r]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
    stretch[0]!,
    stretch[1]!,
    stretch[2]!,
  ];
  // The matrix to be inverted, symmetric up to the rounding of the rotation.
  const [xx, yy, zz]: readonly [number, number, number] = [
    q.y + r.z,
    p.x + r.z,
    p.x + q.y,
  ];
  const [xy, xz, yz]: readonly [number, number, number] = [
    -(p.y + q.x) / 2,
    -(p.z + r.x) / 2,
    -(q.z + r.y) / 2,
  ];
  const [ax, ay, az]: readonly [number, number, number] = [
    yy * zz - yz * yz,
    xz * yz - xy * zz,
    xy * yz - xz * yy,
  ];
  const [by, bz, cz]: readonly [number, number, number] = [
    xx * zz - xz * xz,
    xy * xz - xx * yz,
    xx * yy - xy * xy,
  ];
  const whole: number = xx * ax + xy * ay + xz * az;
  return (rate: Float64Array): IAutoMovieVector3 => {
    const change: readonly IAutoMovieVector3[] = turnBack(rate);
    const [a, b, c]: readonly number[] = [
      change[1]!.z - change[2]!.y,
      change[2]!.x - change[0]!.z,
      change[0]!.y - change[1]!.x,
    ];
    return rotateVector(rotation, {
      x: (ax * a! + ay * b! + az * c!) / whole,
      y: (ay * a! + by * b! + bz * c!) / whole,
      z: (az * a! + bz * b! + cz * c!) / whole,
    });
  };
}

import type { IAutoMovieJacobianCofactor } from "@automovie/interface";

/**
 * Cofactor matrix and determinant of any row-major 3x3 Jacobian.
 *
 * The matrix transports oriented area vectors also where the map turns space
 * over, because `cross(J u, J v)` is the cofactor matrix times `cross(u, v)`
 * for every `J`. Both may overflow; the caller reads the determinant's sign and
 * what it uses of the matrix.
 */
export function readJacobianCofactor(
  jacobian: ArrayLike<number>,
): IAutoMovieJacobianCofactor {
  const ax: number = jacobian[0]!;
  const bx: number = jacobian[1]!;
  const cx: number = jacobian[2]!;
  const ay: number = jacobian[3]!;
  const by: number = jacobian[4]!;
  const cy: number = jacobian[5]!;
  const az: number = jacobian[6]!;
  const bz: number = jacobian[7]!;
  const cz: number = jacobian[8]!;
  const bcx: number = by * cz - bz * cy;
  const bcy: number = bz * cx - bx * cz;
  const bcz: number = bx * cy - by * cx;
  const cax: number = cy * az - cz * ay;
  const cay: number = cz * ax - cx * az;
  const caz: number = cx * ay - cy * ax;
  const abx: number = ay * bz - az * by;
  const aby: number = az * bx - ax * bz;
  const abz: number = ax * by - ay * bx;
  return {
    determinant: ax * bcx + ay * bcy + az * bcz,
    matrix: [bcx, cax, abx, bcy, cay, aby, bcz, caz, abz],
  };
}

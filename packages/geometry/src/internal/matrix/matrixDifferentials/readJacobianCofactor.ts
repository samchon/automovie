import type {
  IAutoMovieJacobianCofactor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { create } from "../../vectors/vector3/create";
import { cross } from "../../vectors/vector3/cross";

/**
 * Cofactor matrix and determinant of any row-major 3x3 Jacobian.
 *
 * The matrix transports oriented area vectors also where the map turns space
 * over, because `cross(J u, J v)` is the cofactor matrix times `cross(u, v)`
 * for every `J`. Both may overflow; the caller reads the determinant's sign and
 * what it uses of the matrix.
 */
export function readJacobianCofactor(
  jacobian: readonly number[],
): IAutoMovieJacobianCofactor {
  const a: IAutoMovieVector3 = create(jacobian[0], jacobian[3], jacobian[6]);
  const b: IAutoMovieVector3 = create(jacobian[1], jacobian[4], jacobian[7]);
  const c: IAutoMovieVector3 = create(jacobian[2], jacobian[5], jacobian[8]);
  const bc: IAutoMovieVector3 = cross(b, c);
  const ca: IAutoMovieVector3 = cross(c, a);
  const ab: IAutoMovieVector3 = cross(a, b);
  return {
    determinant: a.x * bc.x + a.y * bc.y + a.z * bc.z,
    matrix: [bc.x, ca.x, ab.x, bc.y, ca.y, ab.y, bc.z, ca.z, ab.z],
  };
}

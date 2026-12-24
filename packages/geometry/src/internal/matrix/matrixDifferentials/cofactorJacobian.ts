import type { IAutoMovieJacobianCofactor } from "@automovie/interface";

import { representableBinary64 } from "../../binary64/representableBinary64";
import { readJacobianCofactor } from "./readJacobianCofactor";

/**
 * Compute the cofactor matrix and determinant of an orientation-preserving 3x3
 * Jacobian.
 *
 * The row-major cofactor matrix is det(J) inverse(J)^T, so it transports
 * oriented area vectors. Throws for a wrong length, a nonpositive determinant
 * or an overflowing determinant term. Cofactor entries can overflow with a
 * finite determinant, so the consumer checks each transported vector.
 */
export function cofactorJacobian(
  jacobian: readonly number[],
): IAutoMovieJacobianCofactor {
  if (jacobian.length !== 9)
    throw new Error("Mesh Jacobian needs nine row-major entries.");
  const cofactor: IAutoMovieJacobianCofactor = readJacobianCofactor(jacobian);
  if (!representableBinary64(cofactor.determinant) || cofactor.determinant <= 0)
    throw new Error(
      "Mesh deformation must not overflow and must preserve local surface orientation.",
    );
  return cofactor;
}

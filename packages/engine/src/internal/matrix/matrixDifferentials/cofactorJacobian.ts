import {
  IAutoMovieVector3,
  type IAutoMovieJacobianCofactor,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Return a determinant product or sum, throwing where it overflows binary64.
 */
function admitJacobianTerm(result: number): number {
  if (AutoMovieEngineMath.overflowsBinary64(result))
    throw new Error(
      "Mesh deformation must not overflow and must preserve local surface orientation.",
    );
  return result;
}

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
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    jacobian[0],
    jacobian[3],
    jacobian[6],
  );
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    jacobian[1],
    jacobian[4],
    jacobian[7],
  );
  const c: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    jacobian[2],
    jacobian[5],
    jacobian[8],
  );
  const bc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(b, c);
  const ca: IAutoMovieVector3 = AutoMovieEngineVector3.cross(c, a);
  const ab: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const determinant: number = admitJacobianTerm(
    admitJacobianTerm(
      admitJacobianTerm(a.x * bc.x) + admitJacobianTerm(a.y * bc.y),
    ) + admitJacobianTerm(a.z * bc.z),
  );
  if (determinant <= 0)
    throw new Error(
      "Mesh deformation must not overflow and must preserve local surface orientation.",
    );
  return {
    determinant,
    matrix: [bc.x, ca.x, ab.x, bc.y, ca.y, ab.y, bc.z, ca.z, ab.z],
  };
}

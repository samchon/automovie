import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";


/** Map a dimensionless shoulder to the middle weight `r / (1 - r)`. */
export function weight<T>(ops: IAutoMovieAlgebra<T>, r: T): T {
  return ops.divide(r, ops.subtract(ops.constant(1), r));
}

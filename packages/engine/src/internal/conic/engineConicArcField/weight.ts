import type { IAutoMovieAlgebra } from "@automovie/interface";

export function weight<T>(ops: IAutoMovieAlgebra<T>, r: T): T {
  return ops.divide(r, ops.subtract(ops.constant(1), r));
}


import { weight } from "./weight";
import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";

/** Endpoint curvature, in inverse source length. */
export function curvature<T>(ops: IAutoMovieAlgebra<T>, a: T, b: T, r: T): T {
  const w: T = weight(ops, r);
  const divisor: T = ops.multiply(
    ops.multiply(ops.multiply(ops.multiply(ops.constant(2), w), w), b),
    b,
  );
  return ops.divide(a, divisor);
}

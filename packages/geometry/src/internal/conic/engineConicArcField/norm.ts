import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";


/** Euclidean norm of a regular vector with a frozen scaling gauge. */
export function norm<T>(ops: IAutoMovieAlgebra<T>, a: T, b: T): T {
  const scale: number = Math.max(
    Math.abs(ops.value(a)),
    Math.abs(ops.value(b)),
  );
  const gauge: T = ops.constant(scale);
  const x: T = ops.divide(a, gauge);
  const y: T = ops.divide(b, gauge);
  return ops.multiply(
    gauge,
    ops.sqrt(ops.add(ops.multiply(x, x), ops.multiply(y, y))),
  );
}

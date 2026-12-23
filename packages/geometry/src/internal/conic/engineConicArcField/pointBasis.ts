
import type { Basis } from "./Basis";
import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";

/** Prepare the normalized Bernstein terms in pre-velocity operation order. */
export function pointBasis<T>(
  ops: IAutoMovieAlgebra<T>,
  a: T,
  b: T,
  w: T,
  t: T,
): Basis<T> {
  const scale: number = Math.max(
    Math.abs(ops.value(a)),
    Math.abs(ops.value(b)),
  );
  const gauge: T = ops.constant(scale);
  const A: T = ops.divide(a, gauge);
  const B: T = ops.divide(b, gauge);
  const s: T = ops.subtract(ops.constant(1), t);
  const middle: T = ops.multiply(
    ops.multiply(ops.multiply(ops.constant(2), w), t),
    s,
  );
  const left: T = ops.add(ops.multiply(s, s), middle);
  const right: T = ops.add(middle, ops.multiply(t, t));
  const denominator: T = ops.add(left, ops.multiply(t, t));
  return { a: A, b: B, gauge, left, right, denominator };
}

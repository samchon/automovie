import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";


/** Positive magnitudes of the quadratic's native velocity. */
export function velocity<T>(
  ops: IAutoMovieAlgebra<T>,
  a: T,
  b: T,
  w: T,
  t: T,
): readonly [T, T] {
  const s: T = ops.subtract(ops.constant(1), t);
  const middle: T = ops.multiply(
    ops.multiply(ops.multiply(ops.constant(2), w), t),
    s,
  );
  const denominator: T = ops.add(
    ops.add(ops.multiply(s, s), middle),
    ops.multiply(t, t),
  );
  return [
    ops.divide(
      ops.divide(
        ops.multiply(
          ops.multiply(ops.multiply(ops.constant(2), a), t),
          ops.add(s, ops.multiply(w, t)),
        ),
        denominator,
      ),
      denominator,
    ),
    ops.divide(
      ops.divide(
        ops.multiply(
          ops.multiply(ops.multiply(ops.constant(2), b), s),
          ops.add(t, ops.multiply(w, s)),
        ),
        denominator,
      ),
      denominator,
    ),
  ];
}

import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import { atan2Binary64 } from "../../binary64/binary64Operations";

/**
 * Read a point jet's atan2 as a jet.
 *
 * First partials are `B x B_i / |B|^2`; second partials by the quotient rule.
 */
export function phaseJet(
  B: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
): IAutoMovieConicFieldJet.IJet {
  const [x, y] = B;
  const q: number = x[0] * x[0] + y[0] * y[0];
  function first(i: number): number {
    return (x[0] * y[i]! - y[0] * x[i]!) / q;
  }
  function qd(i: number): number {
    return 2 * (x[0] * x[i]! + y[0] * y[i]!);
  }

  // d/dj (x y_i - y x_i) = x_j y_i + x y_ij - y_j x_i - y x_ij.
  function second(i: number, j: number, ij: number): number {
    return (
      (x[j]! * y[i]! + x[0] * y[ij]! - y[j]! * x[i]! - y[0] * x[ij]!) / q -
      ((x[0] * y[i]! - y[0] * x[i]!) * qd(j)) / (q * q)
    );
  }
  return [
    atan2Binary64(y[0], x[0]),
    first(1),
    first(2),
    second(1, 1, 3),
    second(1, 2, 4),
    second(2, 2, 5),
  ];
}

import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";

const AD = AutoMovieGeometryConicOperations.AD;

/** The z component of `a × b` for jet-valued 2D vectors. */
export function crossJet(
  a: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
  b: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
): IAutoMovieConicFieldJet.IJet {
  return AD.subtract(AD.multiply(a[0], b[1]), AD.multiply(a[1], b[0]));
}

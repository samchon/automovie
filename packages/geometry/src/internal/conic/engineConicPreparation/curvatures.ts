
import { policy } from "./policy";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

/** Compute each guide's curvature independently, in callback order. */
export function curvatures<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  extents: readonly T[],
  shoulders: readonly T[],
): [T, T, T, T] {
  return policy(ops, extents, shoulders, null);
}

import type { IAutoMovieConicFieldJet } from "@automovie/interface";

import { policy } from "./policy";

/** Compute each guide's curvature independently, in callback order. */
export function curvatures<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  extents: readonly T[],
  shoulders: readonly T[],
): [T, T, T, T] {
  return policy(ops, extents, shoulders, null);
}

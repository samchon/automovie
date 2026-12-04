import type { IAutoMovieConicFieldJet, IAutoMovieViewConic } from "@automovie/interface";

import { build } from "./build";

export function geometry<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  extents: readonly T[],
  shoulders: readonly T[],
  curvatures: readonly T[],
): IAutoMovieViewConic.ICurve<T> {
  return build(ops, extents, shoulders, curvatures, null);
}

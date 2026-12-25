import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { build } from "./build";

/** Admit generic quarters and sequence their end callbacks. */
export function geometry<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  extents: readonly T[],
  shoulders: readonly T[],
  curvatures: readonly T[],
): IAutoMovieViewConic.ICurve<T> {
  return build(ops, extents, shoulders, curvatures, null);
}

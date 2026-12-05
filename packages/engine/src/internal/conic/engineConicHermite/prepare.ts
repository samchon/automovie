import type { IAutoMovieConicFieldJet, IAutoMovieConicHermite, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicPreparation } from "../../../geometry/AutoMovieEngineConicPreparation";

/** Prepare the rational G2 end in scalar or source-Hessian algebra. */
export function prepare<T>(
  ops: IAutoMovieConicFieldJet.IAlgebra<T>,
  a: T,
  b: T,
  r: T,
  shared: T,
): IAutoMovieResult<IAutoMovieConicHermite.IPatch<T> | null> {
  const own: T = AutoMovieEngineConicArcField.curvature(ops, a, b, r);
  return AutoMovieEngineConicPreparation.end(ops, a, b, r, shared, own);
}

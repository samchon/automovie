import type { IAutoMovieLoftChain } from "@automovie/interface";

import { AutoMovieEngineHarmonicCurve } from "../../../geometry/AutoMovieEngineHarmonicCurve";
import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";

/** Evaluate a section's point and phase derivative, `[x, z, dx, dz]`. */
export function readLoftChainSection(
  chain: IAutoMovieLoftChain,
  coefficients: readonly number[],
  t: number,
): [number, number, number, number] {
  return chain.basis === "spline"
    ? AutoMovieEngineSplineCurve.evaluate(coefficients, chain.order, t)
    : AutoMovieEngineHarmonicCurve.evaluate(coefficients, chain.order, t);
}

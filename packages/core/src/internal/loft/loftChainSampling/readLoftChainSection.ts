import type { IAutoMovieLoftChain } from "@automovie/interface";

import { AutoMovieCoreHarmonicCurve } from "../../../geometry/curve/AutoMovieCoreHarmonicCurve";
import { AutoMovieCoreSplineCurve } from "../../../geometry/curve/AutoMovieCoreSplineCurve";

/** Evaluate a section's point and phase derivative, `[x, z, dx, dz]`. */
export function readLoftChainSection(
  chain: IAutoMovieLoftChain,
  coefficients: readonly number[],
  t: number,
): [number, number, number, number] {
  return chain.basis === "spline"
    ? AutoMovieCoreSplineCurve.evaluate(coefficients, chain.order, t)
    : AutoMovieCoreHarmonicCurve.evaluate(coefficients, chain.order, t);
}

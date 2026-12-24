
import { AutoMovieGeometryHarmonicCurve } from "../../../geometry/curve/AutoMovieGeometryHarmonicCurve";
import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/** Evaluate a section's point and phase derivative, `[x, z, dx, dz]`. */
export function readLoftChainSection(
  chain: IAutoMovieLoftChain,
  coefficients: readonly number[],
  t: number,
): [number, number, number, number] {
  return chain.basis === "spline"
    ? AutoMovieGeometrySplineCurve.evaluate(coefficients, chain.order, t)
    : AutoMovieGeometryHarmonicCurve.evaluate(coefficients, chain.order, t);
}

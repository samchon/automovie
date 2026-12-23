import { AutoMovieGeometryHarmonicCurve } from "../../../geometry/curve/AutoMovieGeometryHarmonicCurve";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/**
 * Read the in-plane centre of a section from its coefficients.
 *
 * A harmonic section uses its constant terms; a spline section averages its
 * controls.
 */
export function center(
  chain: IAutoMovieLoftChain,
  coefficients: readonly number[],
): [number, number] {
  if (chain.basis !== "spline")
    return [
      coefficients[0]!,
      coefficients[AutoMovieGeometryHarmonicCurve.width(chain.order)]!,
    ];
  const n: number = chain.order;
  let x: number = 0;
  let z: number = 0;
  for (let i: number = 0; i < n; i++) {
    x += coefficients[i]!;
    z += coefficients[n + i]!;
  }
  return [x / n, z / n];
}

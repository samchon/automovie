import type { IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieEngineHarmonicCurve } from "../../../geometry/AutoMovieEngineHarmonicCurve";

export function center(
  chain: IAutoMovieLoftChain,
  coefficients: readonly number[],
): [number, number] {
  if (chain.basis !== "spline")
    return [
      coefficients[0]!,
      coefficients[AutoMovieEngineHarmonicCurve.width(chain.order)]!,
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

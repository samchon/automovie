import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegReflection } from "@automovie/interface";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function sided(
  local: readonly AutoMovieVector3Tuple[],
  sign: 1 | -1,
): IAutoMovieHumanLegReflection.ISidedResult {
  function read(m: number): AutoMovieVector3Tuple {
    return local[
      sign === 1
        ? m
        : (AutoMovieHumanLegSampling.ORDER - m) %
          AutoMovieHumanLegSampling.ORDER
    ]!;
  }
  const samples: AutoMovieVector3Tuple[] = local.map(
    (_: AutoMovieVector3Tuple, m: number): AutoMovieVector3Tuple => read(m),
  );
  return {
    coefficients: AutoMovieEngineSplineCurve.interpolate(
      samples.map((p: AutoMovieVector3Tuple): [number, number] => [
        p[0],
        sign * p[1],
      ]),
    ),
    lift: AutoMovieEngineSplineCurve.interpolate(
      samples.map((p: AutoMovieVector3Tuple): [number, number] => [p[2], 0]),
    ).slice(0, AutoMovieHumanLegSampling.ORDER),
  };
}

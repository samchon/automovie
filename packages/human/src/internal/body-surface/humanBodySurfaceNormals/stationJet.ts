import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieHumanBodySurfaceNormals, IAutoMovieLoftChain } from "@automovie/interface";

import { STEP } from "./STEP";

export function stationJet(
  target: IAutoMovieLoftChain,
  s: number,
): IAutoMovieHumanBodySurfaceNormals.IStationJet {
  const bottom: number = target.layers[0]!.y;
  const top: number = target.layers[target.layers.length - 1]!.y;
  function sample(
    y: number,
  ): IAutoMovieHumanBodySurfaceNormals.IStationSample {
    return {
      at: AutoMovieEngineLoftPoint.sampler(target, y),
    };
  }
  return {
    here: AutoMovieEngineLoftPoint.phaseSampler(target, s),
    lo: sample(Math.max(bottom, s - STEP)),
    hi: sample(Math.min(top, s + STEP)),
  };
}

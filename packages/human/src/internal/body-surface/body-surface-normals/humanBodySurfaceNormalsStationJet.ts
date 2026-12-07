import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type {
  IAutoMovieHumanBodySurfaceNormals,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { HUMAN_BODY_SURFACE_NORMALS_STEP } from "./HUMAN_BODY_SURFACE_NORMALS_STEP";

/** Sections at a station and STEP mm to either side, clamped into the chain. */
export function humanBodySurfaceNormalsStationJet(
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
    lo: sample(Math.max(bottom, s - HUMAN_BODY_SURFACE_NORMALS_STEP)),
    hi: sample(Math.min(top, s + HUMAN_BODY_SURFACE_NORMALS_STEP)),
  };
}

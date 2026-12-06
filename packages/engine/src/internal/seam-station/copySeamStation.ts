import type {
  IAutoMovieLoftChain,
  IAutoMovieSeamStation,
} from "@automovie/interface";

import { AutoMovieEngineStationHermite } from "../../geometry/AutoMovieEngineStationHermite";
import { horizontal } from "../surface-frame/engineLoftFrame/horizontal";

/**
 * Copy a shared layer's owner jets, scaling slopes by `factor` and curvatures
 * by its square, as the chain rule of a reparameterized station does.
 */
export function copySeamStation(
  owner: IAutoMovieLoftChain.ILayer,
  factor: number,
): IAutoMovieSeamStation.ICopy {
  if (owner.curvatures === undefined || owner.frameSlopes === undefined)
    throw new Error("A shared layer's owner carries no jets");
  return {
    coefficients: [...owner.coefficients],
    plane: AutoMovieEngineStationHermite.flat(
      owner.frame ?? horizontal(owner.y),
    ),
    slopes: owner.slopes.map((v: number): number => v * factor),
    curvatures: owner.curvatures.map(
      (v: number): number => v * factor * factor,
    ),
    frameSlopes: AutoMovieEngineStationHermite.flat(owner.frameSlopes).map(
      (v: number): number => v * factor,
    ),
    frameCurvatures: AutoMovieEngineStationHermite.flat(
      owner.frameCurvatures!,
    ).map((v: number): number => v * factor * factor),
  };
}

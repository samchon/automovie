
import { AutoMovieGeometryStationHermite } from "../../geometry/curve/AutoMovieGeometryStationHermite";
import { horizontal } from "../surface-frame/engineLoftFrame/horizontal";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieSeamStation } from "../../geometry/solid/IAutoMovieSeamStation";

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
    plane: AutoMovieGeometryStationHermite.flat(
      owner.frame ?? horizontal(owner.y),
    ),
    slopes: owner.slopes.map((v: number): number => v * factor),
    curvatures: owner.curvatures.map(
      (v: number): number => v * factor * factor,
    ),
    frameSlopes: AutoMovieGeometryStationHermite.flat(owner.frameSlopes).map(
      (v: number): number => v * factor,
    ),
    frameCurvatures: AutoMovieGeometryStationHermite.flat(
      owner.frameCurvatures!,
    ).map((v: number): number => v * factor * factor),
  };
}

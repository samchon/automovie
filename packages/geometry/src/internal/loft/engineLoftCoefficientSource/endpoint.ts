import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieStationHermite } from "../../../geometry/curve/IAutoMovieStationHermite";


/** Read a layer's Hermite endpoint in its retained parameter. */
export function endpoint(
  layer: IAutoMovieLoftChain.ILayer,
): IAutoMovieStationHermite.IEnd {
  return {
    value: layer.coefficients,
    slope: layer.coefficientSource!.slopes,
    curvature: layer.coefficientSource!.curvatures,
  };
}

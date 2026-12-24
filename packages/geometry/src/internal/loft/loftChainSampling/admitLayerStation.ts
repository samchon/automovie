import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/**
 * Admit up to 1e-9 mm of outward roundoff and return the corresponding
 * principal station. Preserve the exact input, including signed zero,
 * throughout the closed layer interval.
 */
export function admitLayerStation(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const bottom: number = chain.layers[0]!.y;
  const top: number = chain.layers[chain.layers.length - 1]!.y;
  return station < bottom - 1e-9 || station > top + 1e-9
    ? refuseGeometry(
        "surface",
        `Station ${station} is outside chain ${chain.name}`,
        { path: "$input.station", value: station },
      )
    : {
        success: true,
        value: station < bottom ? bottom : station > top ? top : station,
      };
}

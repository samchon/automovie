import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarRidge,
  IAutoMovieHumanHeadEarRidgeAxis,
} from "@automovie/interface";

import { humanHeadEarRidgeAxisOf } from "../../../internal/head/head-ear-ridge-axis/humanHeadEarRidgeAxisOf";

/**
 * Original ridge coordinate sources and the frame that borrows a canonical
 * fork.
 */
export namespace AutoMovieHumanHeadEarRidgeAxis {
  /**
   * Keep path points while a borrowed fork owns its entire initial plane.
   */
  export function of(
    name: string,
    points: AutoMovieVector3Tuple[],
    stations: number[],
    normal: AutoMovieVector3Tuple,
    ports: IAutoMovieHumanHeadEarRidge.IPorts,
  ): IAutoMovieHumanHeadEarRidgeAxis.IOfResult {
    return humanHeadEarRidgeAxisOf(name, points, stations, normal, ports);
  }
}

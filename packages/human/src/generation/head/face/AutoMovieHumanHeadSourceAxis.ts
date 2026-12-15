import type {
  AutoMovieVector3Tuple,
  IAutoMovieViewAxis,
  IAutoMovieViewParallelAxis,
} from "@automovie/interface";

import { humanHeadSourceAxisOf } from "../../../internal/head/head-source-axis/humanHeadSourceAxisOf";

/**
 * Author a head part's parallel planes from their original coordinate curves.
 * The engine owns interpolation and retains this exact metre declaration
 * for the head tree; no frame function is sampled back into another axis.
 */
export namespace AutoMovieHumanHeadSourceAxis {
  /**
   * Prepare authored world-mm origin curves and fixed unit chart directions.
   */
  export function of(
    origin: IAutoMovieViewParallelAxis.IOrigin,
    u: AutoMovieVector3Tuple,
    v: AutoMovieVector3Tuple,
  ): IAutoMovieViewAxis.IAxis {
    return humanHeadSourceAxisOf(origin, u, v);
  }
}

import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentSeams } from "../internal/garment-seams/garmentSeams";

export namespace AutoMovieCoreGarmentSeams {
  /**
   * Sew validated counterclockwise panels at the supplied kg/m².
   *
   * Every edge must be completely sewn or named as an opening.
   * Reports input, seam and coverage faults in declaration order before
   * triangulation and physical incidence checks. Retained darts stay unfolded.
   */
  export function compile(
    pattern: IAutoMovieGarmentPattern,
    seams: readonly IAutoMovieGarmentSeam[],
    density: number = 1,
  ): IAutoMovieResult<IAutoMovieGarmentTopology, IAutoMovieGeometryError, null> {
    return garmentSeams(pattern, seams, density);
  }
}

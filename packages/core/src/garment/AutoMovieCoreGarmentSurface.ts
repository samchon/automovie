import type {
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";

import { prepareGarmentSurface } from "../internal/garment-history/prepareGarmentSurface";

/** Project sewn particles to distinct material charts without a new solve. */
export namespace AutoMovieCoreGarmentSurface {
  /** One finite XYZ triple per physical particle, in world metres. */
  export type Read = (
    positions: number[],
    step: number,
  ) => IAutoMovieSoftBodySurface;

  /** Prepare once per sewn instance. Normals accumulate across chart duplicates. */
  export function prepare(
    subject: string,
    topology: IAutoMovieGarmentTopology,
  ): IAutoMovieResult<Read, IAutoMovieGeometryError, null> {
    return prepareGarmentSurface(subject, topology);
  }
}

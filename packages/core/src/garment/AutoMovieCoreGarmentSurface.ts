import type { IAutoMovieGarmentTopology, IAutoMovieGarmentWearer, IAutoMovieGeometryError, IAutoMovieResult, IAutoMovieSoftBodySurface, IAutoMovieVector3 } from "@automovie/interface";

import { garmentLeftAxis } from "../internal/garment-history/garmentLeftAxis";
import { prepareGarmentSurface } from "../internal/garment-history/prepareGarmentSurface";

/** Project sewn particles to distinct material charts without a new solve. */
export namespace AutoMovieCoreGarmentSurface {
  /** Horizontal unit left axis. With neither hip supplied, use +X left and +Z front. */
  export function leftAxis(
    joints: IAutoMovieGarmentWearer["joints"],
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
    return garmentLeftAxis(joints);
  }

  /** One finite XYZ triple per physical particle, in world metres. */
  export type Read = (positions: number[], step: number) => IAutoMovieSoftBodySurface;

  /** Prepare once per sewn instance. Normals accumulate across chart duplicates. */
  export function prepare(subject: string, topology: IAutoMovieGarmentTopology): IAutoMovieResult<Read, IAutoMovieGeometryError, null> {
    return prepareGarmentSurface(subject, topology);
  }
}

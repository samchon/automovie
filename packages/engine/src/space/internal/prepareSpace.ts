import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
} from "@automovie/interface";

import { prepareSurface } from "./prepareSurface";

/*
 * Prepare every authored surface's rings and areas for repeated space queries.
 */
export function prepareSpace(space: IAutoMovieSpace): IAutoMoviePreparedSpace {
  return {
    space,
    surfaces: space.surfaces.map(prepareSurface),
  } satisfies IAutoMoviePreparedSpace;
}

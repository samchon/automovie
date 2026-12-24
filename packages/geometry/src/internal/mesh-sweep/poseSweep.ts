import type {
  IAutoMovieGeometryError,
  IAutoMoviePoseSweep,
  IAutoMovieResult,
  IAutoMovieSweep,
} from "@automovie/interface";

import { poseBoundSweep } from "./poseBoundSweep";

/** Pose a sweep's spine and section frames with their assigned bones. */
export function poseSweep(
  props: IAutoMoviePoseSweep.IProps,
): IAutoMovieResult<IAutoMovieSweep, IAutoMovieGeometryError> {
  return poseBoundSweep(props);
}

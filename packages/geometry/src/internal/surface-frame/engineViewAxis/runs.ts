import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { AutoMovieGeometryViewJointedPath } from "../../../geometry/surface/AutoMovieGeometryViewJointedPath";
import { placeRuns } from "./placeRuns";

/**
 * Each segment's straight run on a jointed axis.
 *
 * A point at distance `x` along segment `i` lies at station `start + (x -
 * from)`.
 */
export function runs(
  centres: readonly AutoMovieVector3Tuple[],
  halves: readonly number[],
): IAutoMovieResult<IAutoMovieViewAxis.IRun[], IAutoMovieGeometryError, null> {
  const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath, IAutoMovieGeometryError, null> =
    AutoMovieGeometryViewJointedPath.prepare(centres, halves);
  return path.success ? { success: true, value: placeRuns(path.value) } : path;
}

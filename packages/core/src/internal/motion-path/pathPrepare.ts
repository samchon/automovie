import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IPlacedPath } from "./IPlacedPath";
import { placePath } from "./placePath";
import { readPlacedPath } from "./readPlacedPath";

/**
 * Prepares a path through points, measured by arc length.
 */
export function pathPrepare(
  props: AutoMovieCoreMotionPath.IProps,
): IAutoMovieResult<
  AutoMovieCoreMotionPath.IPointed,
  AutoMovieCoreMotionPath.IError,
  null
> {
  const placed: IAutoMovieResult<
    IPlacedPath,
    AutoMovieCoreMotionPath.IError,
    null
  > = placePath(props);
  return placed.success
    ? { success: true, value: readPlacedPath(placed.value) }
    : placed;
}

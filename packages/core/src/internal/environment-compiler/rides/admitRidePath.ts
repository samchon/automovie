import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IPlacedPath } from "../../motion-path/IPlacedPath";
import { placePath } from "../../motion-path/placePath";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";

/** Admit a ride's path and cut it into measured leaves. */
export function admitRidePath(
  path: IAutoMovieMotionSpatialPath,
  report: (finding: IEnvironmentFinding) => void,
): IPlacedPath | null {
  const placed: IAutoMovieResult<
    IPlacedPath,
    AutoMovieCoreMotionPath.IError,
    null
  > = placePath(path);
  if (placed.success) return placed.value;
  for (const { path: at, value, reason, fix, feasible } of placed.errors)
    report({
      kind: "parameter",
      // "$input.points[2]" becomes "path.points.2".
      axis: at.replace("$input", "path").replace("[", ".").replace("]", ""),
      value,
      reason,
      fix,
      ...(feasible === null ? {} : { feasible }),
    });
  return null;
}

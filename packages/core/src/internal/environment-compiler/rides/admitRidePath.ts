import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieResult,
  IAutoMovieVector3,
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
  let finite: boolean = true;
  const admit = (axis: string, value: number | IAutoMovieVector3): void => {
    const numbers: number[] =
      typeof value === "number" ? [value] : [value.x, value.y, value.z];
    if (numbers.every(Number.isFinite)) return;
    finite = false;
    report({
      kind: "parameter",
      axis,
      value,
      reason: "it holds a number that is not finite",
      fix: "state finite numbers",
    });
  };
  for (const [i, point] of path.points.entries())
    admit(`path.points.${i}`, point);
  for (const [i, tilt] of (path.tilt ?? []).entries())
    admit(`path.tilt.${i}`, tilt);
  if (path.up !== undefined) admit("path.up", path.up);
  if (!finite) return null;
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

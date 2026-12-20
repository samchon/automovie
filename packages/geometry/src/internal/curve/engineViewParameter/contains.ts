import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../../../geometry/construction/AutoMovieGeometryConstructionRelativeTolerance";

/**
 * Tell whether a station lies in the parameter's domain.
 *
 * The endpoint tolerance of `at` is included.
 */
export function contains(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): boolean {
  if (parameter === undefined) return true;
  const extent: number =
    parameter.type === "root"
      ? Math.max(Math.abs(parameter.pole), Math.abs(station))
      : parameter.top - parameter.bottom;
  const tolerance: number =
    AutoMovieGeometryConstructionRelativeTolerance * extent;
  if (parameter.type === "root")
    return (
      (parameter.end === "bottom"
        ? station - parameter.pole
        : parameter.pole - station) >= -tolerance
    );
  return (
    station - parameter.bottom >= -tolerance &&
    parameter.top - station >= -tolerance
  );
}

import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import { AutoMovieEngineConstructionRelativeTolerance } from "../../../geometry/AutoMovieEngineConstructionRelativeTolerance";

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
    AutoMovieEngineConstructionRelativeTolerance * extent;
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

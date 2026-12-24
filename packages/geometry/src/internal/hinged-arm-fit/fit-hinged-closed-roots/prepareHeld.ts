import type { IAutoMovieAngleRange } from "@automovie/interface";

import { AutoMovieGeometryRomTolerance } from "../../../rom/AutoMovieGeometryRomTolerance";
import { ADMITTED } from "./ADMITTED";

export function prepareHeld(
  range: IAutoMovieAngleRange | null,
): (angle: number) => boolean {
  if (range === null)
    return (angle: number): boolean => Math.abs(angle) <= ADMITTED;
  const low: number = range.min + AutoMovieGeometryRomTolerance;
  const high: number = range.max - AutoMovieGeometryRomTolerance;
  return (angle: number): boolean => angle >= low && angle <= high;
}

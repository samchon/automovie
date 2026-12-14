import type { IAutoMovieAngleRange } from "@automovie/interface";

import { AutoMovieCoreRomTolerance } from "../../../rom/AutoMovieCoreRomTolerance";
import { ADMITTED } from "./ADMITTED";

export function prepareHeld(
  range: IAutoMovieAngleRange | null,
): (angle: number) => boolean {
  if (range === null)
    return (angle: number): boolean => Math.abs(angle) <= ADMITTED;
  const low: number = range.min + AutoMovieCoreRomTolerance;
  const high: number = range.max - AutoMovieCoreRomTolerance;
  return (angle: number): boolean => angle >= low && angle <= high;
}

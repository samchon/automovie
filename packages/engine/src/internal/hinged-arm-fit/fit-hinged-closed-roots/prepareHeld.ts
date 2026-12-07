import type { IAutoMovieAngleRange } from "@automovie/interface";

import { AutoMovieEngineRomTolerance } from "../../../rom/AutoMovieEngineRomTolerance";
import { ADMITTED } from "./ADMITTED";

export function prepareHeld(
  range: IAutoMovieAngleRange | null,
): (angle: number) => boolean {
  if (range === null)
    return (angle: number): boolean => Math.abs(angle) <= ADMITTED;
  const low: number = range.min + AutoMovieEngineRomTolerance;
  const high: number = range.max - AutoMovieEngineRomTolerance;
  return (angle: number): boolean => angle >= low && angle <= high;
}

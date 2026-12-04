import type { IAutoMovieViewPart } from "@automovie/interface";

import { frontReading } from "./frontReading";

export function frontRadiusAt(
  part: IAutoMovieViewPart,
  y: number,
  z: number,
): number {
  return frontReading(part, y, z).radius;
}

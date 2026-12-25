import { AutoMovieGeometryScalarArithmeticOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { isCoupled } from "./isCoupled";

/**
 * Tell at which value a coordinate rests that has some value now.
 *
 * A joint that has made whole turns is at rest again after each of them, so it comes to rest at the
 * nearest one and never turns back for it. That holds only where a whole turn leaves everything as it
 * is: not for a slide, not where others follow the coordinate, and not beyond its range.
 */
export function restNear(
  rig: Pick<IAutoMovieResolvedRig, "coordinates" | "couplings">,
  coordinate: number,
  value: number,
): number {
  const { motion, rest, least, most } = rig.coordinates[coordinate]!;
  if ((motion !== "turn" &&
    motion !== "twist") || isCoupled(rig, coordinate))
    return rest;
  const turned: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(rest, value, 360);
  return least <= turned && turned <= most ? turned : rest;
}

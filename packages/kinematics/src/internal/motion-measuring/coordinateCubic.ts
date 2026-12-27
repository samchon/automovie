import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { cubicFrom } from "./cubicFrom";

/**
 * The four coefficients of a coordinate from a second on, in its own unit. A coordinate
 * without a curve keeps its number.
 */
export function coordinateCubic(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  coordinate: number,
  second: number,
): Float64Array {
  const curve: number = body.coordinates[coordinate]!;
  return curve < 0
    ? Float64Array.of(body.still[coordinate]!, 0, 0, 0)
    : cubicFrom(motion.curves[curve]!, 0, second);
}

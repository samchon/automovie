import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction, unscaled.
 *
 * @param d The direction.
 * @returns The same direction as a record.
 */
export function humanConstructionViewDirection(
  d: readonly number[],
): IAutoMovieVector3 {
  return { x: d[0]!, y: d[1]!, z: d[2]! };
}

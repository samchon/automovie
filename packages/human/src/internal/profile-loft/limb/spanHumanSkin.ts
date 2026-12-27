import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";

/**
 * Distance of two jaws of a calliper that close on a section from both sides,
 * in the unit of the section.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees,
 *   or 360 pre-sampled radii at `0..359` degrees.
 * @param along Direction in which the calliper closes, in degrees.
 */
export function spanHumanSkin(
  radius: ((direction: number) => number) | ArrayLike<number>,
  along: number,
): number {
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (let i: number = 0; i < HUMAN_TAPE_DIRECTIONS.length; ++i) {
    const length: number = typeof radius === "function"
      ? radius(i)
      : radius[i]!;
    const way: number = length * (along === 0 ? HUMAN_TAPE_DIRECTIONS[i]!.cos
      : along === 90 ? HUMAN_TAPE_DIRECTIONS[i]!.depth
      : AutoMovieGeometryMath.cos((i - along) * Math.PI / 180));
    low = Math.min(low, way);
    high = Math.max(high, way);
  }
  return high - low;
}

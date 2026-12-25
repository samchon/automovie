import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Directions at which a calliper is read. */
const READINGS: number = 360;

/**
 * Distance of two jaws of a calliper that close on a section from both sides,
 * in the unit of the section.
 *
 * @param radius From the middle of the section to the skin in a direction in degrees,
 *   or 360 pre-sampled radii at `0..359` degrees.
 * @param along Direction in which the calliper closes, in degrees.
 */
export function spanHumanSkin(radius: ((direction: number) => number) | ArrayLike<number>, along: number): number {
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (let i: number = 0; i < READINGS; ++i) {
    const direction: number = i * 360 / READINGS;
    const length: number = typeof radius === "function" ? radius(direction) : radius[i]!;
    const way: number = length * AutoMovieGeometryMath.cos((direction - along) * Math.PI / 180);
    low = Math.min(low, way);
    high = Math.max(high, way);
  }
  return high - low;
}

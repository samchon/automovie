import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/** Enclose one projection onto a scaled direction using directed rounding. */
export function measureProjectionInterval(
  point: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  origin: IAutoMovieVector3,
): [number, number] {
  let low: number = 0;
  let high: number = 0;
  for (const axis of MEASURE_PROJECTION_INTERVALS_AXES) {
    const component: number = direction[axis];
    if (component === 0) continue;
    const difference: number = point[axis] - origin[axis];
    const below: number =
      AutoMovieEngineMath.adjacentFloat64(difference, false) * component;
    const above: number =
      AutoMovieEngineMath.adjacentFloat64(difference, true) * component;
    low = AutoMovieEngineMath.adjacentFloat64(
      low + AutoMovieEngineMath.adjacentFloat64(Math.min(below, above), false),
      false,
    );
    high = AutoMovieEngineMath.adjacentFloat64(
      high + AutoMovieEngineMath.adjacentFloat64(Math.max(below, above), true),
      true,
    );
  }
  return [low, high];
}

/** Read the coordinates in a fixed order for repeatable rounding. */
const MEASURE_PROJECTION_INTERVALS_AXES: readonly ("x" | "y" | "z")[] = [
  "x",
  "y",
  "z",
];

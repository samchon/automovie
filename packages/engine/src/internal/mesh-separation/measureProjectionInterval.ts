import type { IAutoMovieVector3 } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";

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
      adjacentFloat64(difference, false) * component;
    const above: number =
      adjacentFloat64(difference, true) * component;
    low = adjacentFloat64(
      low + adjacentFloat64(Math.min(below, above), false),
      false,
    );
    high = adjacentFloat64(
      high + adjacentFloat64(Math.max(below, above), true),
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

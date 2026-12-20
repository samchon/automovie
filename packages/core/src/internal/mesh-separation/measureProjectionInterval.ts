import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMoviePhysicsVectorsOperations } from "@automovie/physics";
import type { IAutoMovieVector3 } from "@automovie/interface";

const adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
const AXES = AutoMoviePhysicsVectorsOperations.AXES;

/** Enclose one projection onto a scaled direction using directed rounding. */
export function measureProjectionInterval(
  point: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  origin: IAutoMovieVector3,
): [number, number] {
  let low: number = 0;
  let high: number = 0;
  for (const axis of AXES) {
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

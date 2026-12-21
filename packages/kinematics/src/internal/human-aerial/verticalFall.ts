import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

/** Delegate 1-D quadratic-drag vertical flight to `@automovie/physics`. */
export function verticalFall(
  height: number,
  upward: number,
  area: number,
  mass: number,
) {
  return Air.solveVerticalDragFall(height, upward, area, mass);
}

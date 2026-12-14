import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalInertiaEntries } from "./IPhysicalInertiaEntries";

/** Read the entries a mass at a centre adds about a point (parallel axis). */
export function readPhysicalParallelAxisInertia(
  mass: number,
  center: IAutoMovieVector3,
  about: IAutoMovieVector3,
): IPhysicalInertiaEntries {
  const x: number = center.x - about.x;
  const y: number = center.y - about.y;
  const z: number = center.z - about.z;
  const squared: number = x * x + y * y + z * z;
  return [
    mass * (squared - x * x),
    mass * (0 - x * y),
    mass * (0 - x * z),
    mass * (0 - y * x),
    mass * (squared - y * y),
    mass * (0 - y * z),
    mass * (0 - z * x),
    mass * (0 - z * y),
    mass * (squared - z * z),
  ];
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** Map poliastro's standard (x, y, z) to world axes, (y, z, x). */
export function worldOrbitalAxes(
  x: number,
  y: number,
  z: number,
): IAutoMovieVector3 {
  return { x: y, y: z, z: x };
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** Map world (x, y, z) to poliastro's standard axes, (z, x, y). */
export function standardOrbitalAxes(v: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: v.z, y: v.x, z: v.y };
}

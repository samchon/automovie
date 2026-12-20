import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILine } from "./ILine";

/**
 * The world point at one parameter of a line, at the cut height.
 */
export function pointAt(
  line: ILine,
  s: number,
  height: number,
): IAutoMovieVector3 {
  return { x: line.x0 + s * line.dx, y: height, z: line.z0 + s * line.dz };
}

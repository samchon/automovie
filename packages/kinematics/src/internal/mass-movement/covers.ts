import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether each component of a load and all that lies within its error have a number. */
export function covers({ x, y, z }: IAutoMovieVector3, error: number): boolean {
  const reach: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) + error;
  // A rounded force or moment bound can overflow even when its central value fits.
  return error >= 0 && reach >= error && !AutoMovieGeometryMath.overflowsBinary64(reach);
}

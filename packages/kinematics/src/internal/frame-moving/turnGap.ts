import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Greatest distance by which two turns, an angle apart, place a point that lies 1 from their center.
 *
 * It is the norm of the difference of both matrices, which unlike the angle has a rate everywhere. It rises with the angle.
 *
 * @param angle Radians, from 0 to half a turn.
 */
export function turnGap(angle: number): number {
  return 2 * AutoMovieGeometryMath.sin(angle / 2);
}

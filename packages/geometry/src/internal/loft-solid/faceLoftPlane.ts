import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftPlane } from "./ILoftPlane";

/**
 * Lay a frame with its own x square to a plane and its origin on it. The plane
 * x = 0 needs none, so nothing is turned there and back.
 */
export function faceLoftPlane(
  { point, normal }: ILoftPlane,
): ILoftFrame | null {
  const x: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(normal);
  if (!x) throw new RangeError("A plane needs a normal with a length.");
  const away: number = AutoMovieGeometrySolidVector.dot(x, point);
  if (Math.abs(x[0]) === 1 && away === 0) return null;
  // The axis that lies least along the normal gives the second direction its best length.
  const least: number = x.reduce(
    (best, v, a) => (Math.abs(v) < Math.abs(x[best]!) ? a : best),
    0,
  );
  const beside: AutoMovieVector3Tuple = [
    least === 0 ? 1 : 0,
    least === 1 ? 1 : 0,
    least === 2 ? 1 : 0,
  ];
  const y: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(beside, x))!;
  return {
    axes: [x, y, AutoMovieGeometrySolidVector.cross(x, y)],
    origin: [away * x[0], away * x[1], away * x[2]],
  };
}

import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPlanePoint } from "./IPlanePoint";

/**
 * Where an end lies in the plane of its ground, from the level values of its relation.
 *
 * The ground seen from the end lies against where the end lies seen from the ground, and turned by it.
 *
 * @param first Whether the end is frame `a`.
 * @param faces Whether two surfaces meet.
 * @param yaw Turn of the end about the normal of the ground, radians.
 */
export function placeOnGround(
  first: boolean,
  faces: boolean,
  yaw: number,
  { x, z }: IPlanePoint,
): IPlanePoint {
  if (!first) return { x, z };
  const [sine, cosine] = [
    AutoMovieGeometryMath.sin(yaw),
    AutoMovieGeometryMath.cos(yaw),
  ];
  const across: number = faces ? -z : z;
  return { x: -(cosine * x + sine * across), z: sine * x - cosine * across };
}

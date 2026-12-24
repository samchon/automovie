import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPlanePoint } from "./IPlanePoint";

/**
 * Turn the corners of an end from its own axes into those of the ground on which it stands.
 *
 * @param faces Whether two surfaces meet, so that the end is seen from its other side.
 * @param yaw Turn of the end about the normal of the ground, radians.
 */
export function turnOutline(
  corners: readonly IPlanePoint[],
  faces: boolean,
  yaw: number,
): readonly IPlanePoint[] {
  const [sine, cosine] = [
    AutoMovieGeometryMath.sin(yaw),
    AutoMovieGeometryMath.cos(yaw),
  ];
  return corners.map(({ x, z }) => {
    const across: number = faces ? -z : z;
    return { x: cosine * x + sine * across, z: cosine * across - sine * x };
  });
}

import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The planar face's positive distance from the course's common centre.
 */
export function distanceArmourCell(
  face: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): number {
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
    AutoMovieCoreVector3.subtract(face[1]!, face[0]!),
    AutoMovieCoreVector3.subtract(face[2]!, face[0]!),
  );
  return (
    Math.abs(
      AutoMovieCoreVector3.dot(
        normal,
        AutoMovieCoreVector3.subtract(face[0]!, centre),
      ),
    ) / Math.hypot(normal.x, normal.y, normal.z)
  );
}

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The planar face's positive distance from the course's common centre.
 */
export function distanceArmourCell(
  face: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): number {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.subtract(face[1]!, face[0]!),
    AutoMovieEngineVector3.subtract(face[2]!, face[0]!),
  );
  return (
    Math.abs(
      AutoMovieEngineVector3.dot(
        normal,
        AutoMovieEngineVector3.subtract(face[0]!, centre),
      ),
    ) / Math.hypot(normal.x, normal.y, normal.z)
  );
}

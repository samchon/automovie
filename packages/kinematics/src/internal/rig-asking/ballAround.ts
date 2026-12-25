import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

/**
 * A ball around balls of one radius at these points. The mean of the points is its
 * middle, so it need not be the least one.
 */
export function ballAround(
  points: readonly IAutoMovieVector3[],
  radius: number,
): AutoMoviePhysicsClearanceProof.IBall {
  const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    points.reduce(AutoMovieGeometryVector3.add),
    1 / points.length,
  );
  return {
    centre,
    radius: radius + points.reduce((most, point) => Math.max(most, AutoMovieGeometryVector3.distance(point, centre)), 0),
  };
}

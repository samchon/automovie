import type { IHumanMeetingBearingShapeQuery } from "./IHumanMeetingBearingShapeQuery";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";

export function isOnMeetingBearingSurface(query: IHumanMeetingBearingShapeQuery, pose: IAutoMovieRigidTransform, point: IAutoMovieVector3, outward: IAutoMovieVector3): boolean {
  const near = query.nearest(pose, point, point);
  return Math.abs(near.distance) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineVector3.dot(near.normal, outward) > 0;
}

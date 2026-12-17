import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMeetingBearingShapeQuery } from "./IHumanMeetingBearingShapeQuery";

export function isOnMeetingBearingSurface(
  query: IHumanMeetingBearingShapeQuery,
  pose: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
  outward: IAutoMovieVector3,
): boolean {
  const near = query.nearest(pose, point, point);
  return Math.abs(near.distance) <= AutoMovieCoreFilmTolerance.SITE &&
    AutoMovieCoreVector3.dot(near.normal, outward) > 0;
}

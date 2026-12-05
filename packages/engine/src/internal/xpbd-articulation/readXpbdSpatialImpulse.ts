import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Express a linear impulse and its moment about the origin. */
export function readXpbdSpatialImpulse(
  point: IAutoMovieVector3,
  force: IAutoMovieVector3,
): number[] {
  const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(point, force);
  return [moment.x, moment.y, moment.z, force.x, force.y, force.z];
}

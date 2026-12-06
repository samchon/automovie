import type { IAutoMovieVector3 } from "@automovie/interface";
import { cross as crossVector3 } from "../vectors/vector3/cross";


/** Express a linear impulse and its moment about the origin. */
export function readXpbdSpatialImpulse(
  point: IAutoMovieVector3,
  force: IAutoMovieVector3,
): number[] {
  const moment: IAutoMovieVector3 = crossVector3(point, force);
  return [moment.x, moment.y, moment.z, force.x, force.y, force.z];
}

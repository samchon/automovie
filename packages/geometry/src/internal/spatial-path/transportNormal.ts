import type { IAutoMovieVector3 } from "@automovie/interface";

import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import * as Q from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import * as V from "../vectors/vector3";

/**
 * Carry the upper side of a path from one unit direction to the next by the
 * shortest turn. Every half turn is as short as any other where the path turns back
 * on itself, and the one about the upper side keeps it up.
 */
export function transportNormal(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  return V.dot(from, to) < 0 && V.length(V.cross(from, to)) <= UNIT_TOLERANCE
    ? normal
    : Q.rotateVector(shortestArcBetween(from, to), normal);
}

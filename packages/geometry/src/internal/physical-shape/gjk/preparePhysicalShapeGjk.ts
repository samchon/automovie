import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { preparePhysicalShapeGjkAdmitted } from "./preparePhysicalShapeGjkAdmitted";

/**
 * Prepare a certified bound on the signed distance of two widened solids.
 *
 * The support plane and the ball about a feasible difference bound the
 * distance of the widened Minkowski difference. FCL ae86ecde (`gjk-inl.h`)
 * accumulates the support projection and reduces the simplex; Bullet
 * d3afe761 (`btGjkPairDetector.cpp`) probes A(-v) and B(v). Each read admits
 * both borrowed solids; an empty point set or a negative radius yields an
 * unresolved bound.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the support
 * projection and the reduction of the simplex
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the two support points
 * of a direction
 */
export function preparePhysicalShapeGjk(
  floor?: number,
): (
  a: AutoMovieGeometryPhysicsGjkTypes.ISolid,
  b: AutoMovieGeometryPhysicsGjkTypes.ISolid,
  axis?: IAutoMovieVector3,
) => AutoMovieGeometryPhysicsGjkTypes.IBound {
  const { admit, query } = preparePhysicalShapeGjkAdmitted(floor);
  return (a, b, axis) => query(admit(a), admit(b), axis);
}

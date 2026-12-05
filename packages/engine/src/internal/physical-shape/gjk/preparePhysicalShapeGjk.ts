import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { preparePhysicalShapeGjkAdmitted } from "./preparePhysicalShapeGjkAdmitted";

/**
 * Prepare a certified bound on the signed distance of two widened solids.
 *
 * The support plane and the ball about a feasible difference bound the
 * distance of the widened Minkowski difference. FCL ae86ecde (`gjk-inl.h`)
 * accumulates the support projection and reduces the simplex; Bullet
 * d3afe761 (`btGjkPairDetector.cpp`) probes A(-v) and B(v). Each read admits
 * both borrowed solids; an inadmissible floor, radius or point set yields an
 * unresolved bound.
 */
export function preparePhysicalShapeGjk(
  floor?: number,
): (
  a: AutoMovieEnginePhysicsGjkTypes.ISolid,
  b: AutoMovieEnginePhysicsGjkTypes.ISolid,
  axis?: IAutoMovieVector3,
) => AutoMovieEnginePhysicsGjkTypes.IBound {
  const { admit, query } = preparePhysicalShapeGjkAdmitted(floor);
  return (a, b, axis) => query(admit(a), admit(b), axis);
}

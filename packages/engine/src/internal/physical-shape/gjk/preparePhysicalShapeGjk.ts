import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { admitsGjkFloor } from "./admitsGjkFloor";
import { admitsGjkPoints } from "./admitsGjkPoints";
import { admitsGjkRadius } from "./admitsGjkRadius";
import { certifyGjkDistance } from "./certifyGjkDistance";
import { GjkEnclosure } from "./GjkEnclosure";
import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { isGjkProjectionBelow } from "./isGjkProjectionBelow";
import { projectGjkUpper } from "./projectGjkUpper";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

/*
 * The support plane and the ball about a feasible difference bound the signed
 * distance of the widened Minkowski difference. FCL ae86ecde, gjk-inl.h,
 * accumulates the support projection and reduces the feasible simplex.
 * Bullet d3afe761, btGjkPairDetector.cpp, probes A(-v) and B(v).
 */
export function preparePhysicalShapeGjk(
  floor?: number,
): (
  a: AutoMovieEnginePhysicsGjkTypes.ISolid,
  b: AutoMovieEnginePhysicsGjkTypes.ISolid,
  axis?: IAutoMovieVector3,
) => AutoMovieEnginePhysicsGjkTypes.IBound {
  if (!admitsGjkFloor(floor)) return unresolvedGjkBound;
  return (a, b, axis) => {
    const aPoints: readonly IAutoMovieVector3[] = a.points;
    const bPoints: readonly IAutoMovieVector3[] = b.points;
    if (
      !admitsGjkRadius(a.radius) ||
      !admitsGjkRadius(b.radius) ||
      !admitsGjkPoints(aPoints) ||
      !admitsGjkPoints(bPoints)
    )
      return unresolvedGjkBound();
    const arithmetic: GjkEnclosure = new GjkEnclosure();
    return certifyGjkDistance(
      aPoints,
      bPoints,
      toGjkExactVector,
      probeExact,
      arithmetic.add(toGjkExactInterval(a.radius), toGjkExactInterval(b.radius)),
      floor,
      axis,
      arithmetic,
    );
  };
}

/*
 * JoltPhysics 7f019b7 (ConvexHullShape.cpp, HullNoConvex::GetSupport) scans
 * raw vertices and returns just the winner. An exact world vertex likewise
 * needs an interval record only when it enters the distance proof.
 */
function probeExact(
  points: readonly IAutoMovieVector3[],
  direction: IAutoMovieVector3,
): IGjkSupportProbe {
  let point: IAutoMovieVector3 = points[0]!;
  let estimate: number = -Infinity;
  let maximum: number = -Infinity;
  for (const vertex of points) {
    const px: number = vertex.x * direction.x;
    const py: number = vertex.y * direction.y;
    const pz: number = vertex.z * direction.z;
    const projection: number = px + py + pz;
    if (projection > estimate) {
      estimate = projection;
      point = vertex;
    }
    if (
      projection < maximum &&
      isGjkProjectionBelow(px, py, pz, projection, maximum)
    )
      continue;
    maximum = Math.max(
      maximum,
      projectGjkUpper(vertex.x, vertex.y, vertex.z, direction, px, py, pz),
    );
  }
  return { point: toGjkExactVector(point), maximum };
}

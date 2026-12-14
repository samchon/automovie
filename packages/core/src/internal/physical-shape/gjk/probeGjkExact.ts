import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { isGjkProjectionBelow } from "./isGjkProjectionBelow";
import { projectGjkUpper } from "./projectGjkUpper";
import { toGjkExactVector } from "./toGjkExactVector";

/**
 * Probe the exact support vertex along a direction and its upper projection.
 *
 * Raw vertices are scanned and only the first winner is returned, as in
 * JoltPhysics 7f019b7 (`ConvexHullShape.cpp`, `HullNoConvex::GetSupport`).
 */
export function probeGjkExact(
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

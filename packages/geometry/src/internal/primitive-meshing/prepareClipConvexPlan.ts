import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

/**
 * Sutherland-Hodgman clip of a plan polygon against a counter-clockwise convex
 * polygon. A corner that only rounding puts beyond an edge lies on it.
 */
export function prepareClipConvexPlan(
  clip: readonly IAutoMovieVector3[],
): (subject: IAutoMovieVector3[]) => IAutoMovieVector3[] {
  let reach: number = 0;
  for (const { x, z } of clip)
    reach = Math.max(reach, Math.abs(x), Math.abs(z));
  const rounding: number = nestedCoordinateRounding(reach);
  const edges = clip.map((from, edge) => {
    const to: IAutoMovieVector3 = clip[(edge + 1) % clip.length]!;
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    return {
      // The offset from the edge's line times the edge's length.
      distance: (point: IAutoMovieVector3): number =>
        dx * (point.z - from.z) - dz * (point.x - from.x),
      slack: rounding * hypotBinary64(dx, dz),
    };
  });
  function intersection(
    previous: IAutoMovieVector3,
    current: IAutoMovieVector3,
    previousDistance: number,
    currentDistance: number,
  ): IAutoMovieVector3 {
    const progress: number =
      previousDistance / (previousDistance - currentDistance);
    return {
      x: previous.x + (current.x - previous.x) * progress,
      y: 0,
      z: previous.z + (current.z - previous.z) * progress,
    };
  }
  return (subject): IAutoMovieVector3[] => {
    let output: IAutoMovieVector3[] = subject;
    for (const { distance, slack } of edges) {
      if (output.length === 0) break;
      output = clipPlanarPolygonEdge(
        output,
        distance,
        -slack,
        intersection,
      );
    }
    return output;
  };
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { CLIP_EPSILON } from "./CLIP_EPSILON";

/*
 * Sutherland-Hodgman clip of a plan polygon against a counter-clockwise convex
 * polygon.
 */
export function prepareClipConvexPlan(
  clip: readonly IAutoMovieVector3[],
): (subject: IAutoMovieVector3[]) => IAutoMovieVector3[] {
  const distances = clip.map((from, edge) => {
    const to: IAutoMovieVector3 = clip[(edge + 1) % clip.length]!;
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    return (point: IAutoMovieVector3): number =>
      dx * (point.z - from.z) - dz * (point.x - from.x);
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
    for (const distance of distances) {
      if (output.length === 0) break;
      output = clipPlanarPolygonEdge(
        output,
        distance,
        -CLIP_EPSILON,
        intersection,
      );
    }
    return output;
  };
}

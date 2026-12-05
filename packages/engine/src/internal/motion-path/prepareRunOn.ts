import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";

/** Extend an endpoint on its tangent. */
export function prepareRunOn(
  end: AutoMovieEngineMotionPath.ISample,
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  const boundary: number = end.distance;
  return (distance: number): AutoMovieEngineMotionPath.ISample => ({
    distance,
    point: AutoMovieEngineVector3.addScaled(
      end.point,
      end.tangent,
      distance - boundary,
    ),
    tangent: { ...end.tangent },
    rotation: { ...end.rotation },
    curvature: { x: 0, y: 0, z: 0 },
  });
}

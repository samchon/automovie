import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";

/** Extend an endpoint on its tangent. */
export function prepareRunOn(
  end: AutoMovieCoreMotionPath.ISample,
): (distance: number) => AutoMovieCoreMotionPath.ISample {
  const boundary: number = end.distance;
  return (distance: number): AutoMovieCoreMotionPath.ISample => ({
    distance,
    point: AutoMovieCoreVector3.addScaled(
      end.point,
      end.tangent,
      distance - boundary,
    ),
    tangent: { ...end.tangent },
    rotation: { ...end.rotation },
    curvature: { x: 0, y: 0, z: 0 },
  });
}
